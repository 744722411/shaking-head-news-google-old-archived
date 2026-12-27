'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { useTheme } from 'next-themes'
import {
  DEFAULT_RSS_SOURCES,
  DEFAULT_SETTINGS,
  MAX_RSS_SOURCES,
  type AppSettings,
  type DailyStats,
  type RssSource,
} from '@/types/settings'
import {
  getOrCreateTodayStats,
  loadLastSyncTime,
  loadLocalRssEnvelope,
  loadLocalSettings,
  loadLocalStatsMap,
  saveLastSyncTime,
  saveLocalRssEnvelope,
  saveLocalSettings,
  saveLocalStatsMap,
  type RssSourcesEnvelope,
} from '@/lib/storage'
import {
  pullCloudSnapshot,
  pushDailyStatsToCloud,
  pushRssSourcesToCloud,
  pushSettingsToCloud,
  shouldAdoptRemote,
} from '@/lib/cloud-sync'
import { clamp, formatLocalDateKey } from '@/lib/utils'
import { useAuth } from '@/components/auth-provider'
import { I18nProvider } from '@/lib/i18n'
import { dedupeRssSources } from '@/lib/opml'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const CLOUD_DEBOUNCE_MS = 2_000
const READING_TICK_SECONDS = 15

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mq = window.matchMedia(REDUCED_MOTION_QUERY)
  mq.addEventListener('change', callback)
  return () => mq.removeEventListener('change', callback)
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

interface AppSettingsContextValue {
  hydrated: boolean
  settings: AppSettings
  updateSettings: (patch: Partial<AppSettings>) => void
  rssSources: RssSource[]
  setRssSources: (next: RssSource[]) => void
  resetRssSources: () => void
  statsMap: Record<string, DailyStats>
  todayStats: DailyStats
  // Rotation controls
  angle: number
  isPaused: boolean
  prefersReducedMotion: boolean
  effectiveRotationActive: boolean
  togglePause: () => void
  resetAngle: () => void
  // Cloud sync
  isSyncing: boolean
  syncError: string | null
  lastSyncedAt: number | null
  syncNow: () => Promise<void>
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null)

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const { user, services } = useAuth()
  const { setTheme } = useTheme()

  const [storageReady, setStorageReady] = useState(false)
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [rssEnvelope, setRssEnvelope] = useState<RssSourcesEnvelope>({
    sources: DEFAULT_RSS_SOURCES,
    version: 1,
    updatedAt: 0,
  })
  const [statsMap, setStatsMap] = useState<Record<string, DailyStats>>({})
  const [angle, setAngle] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  )

  const swingDirectionRef = useRef<1 | -1>(1)
  const tiltStepRef = useRef<number>(0)
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const settingsRef = useRef(settings)
  const rssRef = useRef(rssEnvelope)
  const statsRef = useRef(statsMap)

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  useEffect(() => {
    rssRef.current = rssEnvelope
  }, [rssEnvelope])

  useEffect(() => {
    statsRef.current = statsMap
  }, [statsMap])

  // Hydrate persisted state asynchronously from localStorage after mount.
  useEffect(() => {
    let cancelled = false
    queueMicrotask(() => {
      if (cancelled) return
      setSettings(loadLocalSettings())
      setRssEnvelope(loadLocalRssEnvelope())
      setStatsMap(loadLocalStatsMap())
      setLastSyncedAt(loadLastSyncTime())
      setStorageReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Apply fontSize, layoutMode, and theme attributes to <html>.
  useEffect(() => {
    if (!storageReady || typeof document === 'undefined') return
    document.documentElement.dataset.fontSize = settings.fontSize
    document.documentElement.dataset.layoutMode = settings.layoutMode
    document.documentElement.lang = settings.language === 'zh' ? 'zh-CN' : 'en'
    setTheme(settings.theme)
  }, [storageReady, settings.fontSize, settings.layoutMode, settings.language, settings.theme, setTheme])

  const scheduleCloudWrite = useCallback(
    (kind: 'settings' | 'rss' | 'stats') => {
      if (!user || !services) return
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current)
      }
      const uid = user.uid
      const db = services.db
      syncTimerRef.current = setTimeout(() => {
        void (async () => {
          try {
            if (kind === 'settings') {
              await pushSettingsToCloud(db, uid, settingsRef.current)
            } else if (kind === 'rss') {
              await pushRssSourcesToCloud(db, uid, rssRef.current)
            } else {
              const todayKey = formatLocalDateKey()
              const today = getOrCreateTodayStats(statsRef.current, todayKey)
              await pushDailyStatsToCloud(db, uid, today)
            }
            const now = Date.now()
            saveLastSyncTime(now)
            setLastSyncedAt(now)
            setSyncError(null)
          } catch (error: unknown) {
            setSyncError(error instanceof Error ? error.message : '云端同步暂不可用，数据已保存在本地')
          }
        })()
      }, CLOUD_DEBOUNCE_MS)
    },
    [user, services]
  )

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current)
      }
    }
  }, [])

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next: AppSettings = {
          ...prev,
          ...patch,
          rotationInterval: clamp(patch.rotationInterval ?? prev.rotationInterval, 15, 300),
          maxAngle: clamp(patch.maxAngle ?? prev.maxAngle, 0.5, 5),
          version: prev.version + 1,
          updatedAt: Date.now(),
        }
        saveLocalSettings(next)
        return next
      })
      scheduleCloudWrite('settings')
    },
    [scheduleCloudWrite]
  )

  const setRssSources = useCallback(
    (nextList: RssSource[]) => {
      const cleaned = dedupeRssSources(nextList).slice(0, MAX_RSS_SOURCES)
      setRssEnvelope((prev) => {
        const next: RssSourcesEnvelope = {
          sources: cleaned,
          version: prev.version + 1,
          updatedAt: Date.now(),
        }
        saveLocalRssEnvelope(next)
        return next
      })
      scheduleCloudWrite('rss')
    },
    [scheduleCloudWrite]
  )

  const resetRssSources = useCallback(() => {
    setRssSources(DEFAULT_RSS_SOURCES.map((item) => ({ ...item })))
  }, [setRssSources])

  const incrementTodayStats = useCallback(
    (deltaSeconds: number, deltaRotations: number) => {
      const todayKey = formatLocalDateKey()
      setStatsMap((prev) => {
        const current = getOrCreateTodayStats(prev, todayKey)
        const updated: DailyStats = {
          date: todayKey,
          readingSeconds: current.readingSeconds + deltaSeconds,
          rotationCount: current.rotationCount + deltaRotations,
          updatedAt: Date.now(),
        }
        const next = { ...prev, [todayKey]: updated }
        saveLocalStatsMap(next)
        return next
      })
      if (deltaRotations > 0 || deltaSeconds >= 60) {
        scheduleCloudWrite('stats')
      }
    },
    [scheduleCloudWrite]
  )

  const syncNow = useCallback(async () => {
    if (!user || !services) return
    setIsSyncing(true)
    setSyncError(null)
    const todayKey = formatLocalDateKey()
    try {
      const snapshot = await pullCloudSnapshot(services.db, user.uid, todayKey)

      if (
        snapshot.settings &&
        shouldAdoptRemote(settingsRef.current.updatedAt, snapshot.settings.updatedAt)
      ) {
        saveLocalSettings(snapshot.settings)
        setSettings(snapshot.settings)
      } else {
        const payload =
          settingsRef.current.updatedAt > 0
            ? settingsRef.current
            : { ...settingsRef.current, updatedAt: Date.now() }
        await pushSettingsToCloud(services.db, user.uid, payload)
      }

      if (snapshot.rss && shouldAdoptRemote(rssRef.current.updatedAt, snapshot.rss.updatedAt)) {
        saveLocalRssEnvelope(snapshot.rss)
        setRssEnvelope(snapshot.rss)
      } else {
        const payload =
          rssRef.current.updatedAt > 0
            ? rssRef.current
            : { ...rssRef.current, updatedAt: Date.now() }
        await pushRssSourcesToCloud(services.db, user.uid, payload)
      }

      const localToday = getOrCreateTodayStats(statsRef.current, todayKey)
      if (
        snapshot.todayStats &&
        shouldAdoptRemote(localToday.updatedAt, snapshot.todayStats.updatedAt)
      ) {
        const merged: DailyStats = {
          date: todayKey,
          readingSeconds: Math.max(localToday.readingSeconds, snapshot.todayStats.readingSeconds),
          rotationCount: Math.max(localToday.rotationCount, snapshot.todayStats.rotationCount),
          updatedAt: Math.max(localToday.updatedAt, snapshot.todayStats.updatedAt),
        }
        const nextMap = { ...statsRef.current, [todayKey]: merged }
        saveLocalStatsMap(nextMap)
        setStatsMap(nextMap)
      } else if (localToday.readingSeconds > 0 || localToday.rotationCount > 0) {
        await pushDailyStatsToCloud(services.db, user.uid, localToday)
      }

      const now = Date.now()
      saveLastSyncTime(now)
      setLastSyncedAt(now)
    } catch (error: unknown) {
      setSyncError(error instanceof Error ? error.message : '云同步失败，本地数据已完整保留')
    } finally {
      setIsSyncing(false)
    }
  }, [user, services])

  // Auto pull once when a user signs in.
  const syncedUidRef = useRef<string | null>(null)
  useEffect(() => {
    if (!storageReady || !user || !services) {
      syncedUidRef.current = null
      return
    }
    if (syncedUidRef.current === user.uid) return
    syncedUidRef.current = user.uid
    void syncNow()
  }, [storageReady, user, services, syncNow])

  // Reading timer (only while tab is visible).
  useEffect(() => {
    if (!storageReady) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        incrementTodayStats(READING_TICK_SECONDS, 0)
      }
    }, READING_TICK_SECONDS * 1000)
    return () => clearInterval(timer)
  }, [storageReady, incrementTodayStats])

  const effectiveRotationActive =
    storageReady &&
    settings.rotationEnabled &&
    !isPaused &&
    (!prefersReducedMotion || settings.overrideReducedMotion)

  // Gentle reading-container rotation engine.
  useEffect(() => {
    if (!effectiveRotationActive) {
      return
    }

    const intervalMs = clamp(settings.rotationInterval, 15, 300) * 1000
    const maxDeg = clamp(settings.maxAngle, 0.5, 5)

    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return

      let nextAngle = 0
      if (settings.rotationMode === 'swing') {
        swingDirectionRef.current = swingDirectionRef.current === 1 ? -1 : 1
        nextAngle = Number((swingDirectionRef.current * maxDeg).toFixed(2))
      } else {
        const pattern = [maxDeg, 0, -maxDeg, 0]
        nextAngle = Number((pattern[tiltStepRef.current % pattern.length] ?? 0).toFixed(2))
        tiltStepRef.current += 1
      }

      setAngle(nextAngle)
      incrementTodayStats(0, 1)
    }, intervalMs)

    return () => clearInterval(timer)
  }, [
    effectiveRotationActive,
    settings.rotationInterval,
    settings.maxAngle,
    settings.rotationMode,
    incrementTodayStats,
  ])

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev)
  }, [])

  const resetAngle = useCallback(() => {
    setAngle(0)
  }, [])

  const todayStats = useMemo(() => getOrCreateTodayStats(statsMap), [statsMap])

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      hydrated: storageReady,
      settings,
      updateSettings,
      rssSources: rssEnvelope.sources,
      setRssSources,
      resetRssSources,
      statsMap,
      todayStats,
      angle: effectiveRotationActive ? angle : settings.rotationEnabled && !isPaused ? 0 : angle,
      isPaused,
      prefersReducedMotion,
      effectiveRotationActive,
      togglePause,
      resetAngle,
      isSyncing,
      syncError,
      lastSyncedAt,
      syncNow,
    }),
    [
      storageReady,
      settings,
      updateSettings,
      rssEnvelope.sources,
      setRssSources,
      resetRssSources,
      statsMap,
      todayStats,
      angle,
      isPaused,
      prefersReducedMotion,
      effectiveRotationActive,
      togglePause,
      resetAngle,
      isSyncing,
      syncError,
      lastSyncedAt,
      syncNow,
    ]
  )

  return (
    <AppSettingsContext.Provider value={value}>
      <I18nProvider language={settings.language}>{children}</I18nProvider>
    </AppSettingsContext.Provider>
  )
}

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext)
  if (!ctx) {
    throw new Error('useAppSettings must be used inside AppSettingsProvider')
  }
  return ctx
}
