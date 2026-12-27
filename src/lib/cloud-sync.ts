import { doc, getDoc, setDoc, type Firestore } from 'firebase/firestore'
import {
  AppSettingsSchema,
  DailyStatsSchema,
  MAX_RSS_SOURCES,
  RssSourceSchema,
  type AppSettings,
  type DailyStats,
  type RssSource,
} from '@/types/settings'
import type { RssSourcesEnvelope } from '@/lib/storage'

export interface CloudSnapshot {
  settings: AppSettings | null
  rss: RssSourcesEnvelope | null
  todayStats: DailyStats | null
}

function settingsDocRef(db: Firestore, uid: string) {
  return doc(db, 'users', uid, 'settings', 'profile')
}

function rssDocRef(db: Firestore, uid: string) {
  return doc(db, 'users', uid, 'rss_sources', 'list')
}

function dailyStatsDocRef(db: Firestore, uid: string, dateKey: string) {
  return doc(db, 'users', uid, 'daily_stats', dateKey)
}

export function shouldAdoptRemote(localUpdatedAt: number, remoteUpdatedAt: number): boolean {
  if (remoteUpdatedAt <= 0) return false
  if (localUpdatedAt <= 0) return true
  return remoteUpdatedAt > localUpdatedAt
}

export async function pullCloudSnapshot(
  db: Firestore,
  uid: string,
  todayDateKey: string
): Promise<CloudSnapshot> {
  // On-demand getDoc reads only (no persistent listeners) to protect Starter Tier shared quota.
  const [settingsSnap, rssSnap, statsSnap] = await Promise.all([
    getDoc(settingsDocRef(db, uid)),
    getDoc(rssDocRef(db, uid)),
    getDoc(dailyStatsDocRef(db, uid, todayDateKey)),
  ])

  let settings: AppSettings | null = null
  if (settingsSnap.exists()) {
    const checked = AppSettingsSchema.safeParse(settingsSnap.data())
    if (checked.success) settings = checked.data
  }

  let rss: RssSourcesEnvelope | null = null
  if (rssSnap.exists()) {
    const raw = rssSnap.data() as { sources?: unknown; version?: unknown; updatedAt?: unknown }
    const sources: RssSource[] = []
    if (Array.isArray(raw.sources)) {
      for (const entry of raw.sources.slice(0, MAX_RSS_SOURCES)) {
        const checked = RssSourceSchema.safeParse(entry)
        if (checked.success) sources.push(checked.data)
      }
    }
    rss = {
      sources,
      version: typeof raw.version === 'number' && raw.version > 0 ? raw.version : 1,
      updatedAt: typeof raw.updatedAt === 'number' && raw.updatedAt >= 0 ? raw.updatedAt : 0,
    }
  }

  let todayStats: DailyStats | null = null
  if (statsSnap.exists()) {
    const checked = DailyStatsSchema.safeParse(statsSnap.data())
    if (checked.success) todayStats = checked.data
  }

  return { settings, rss, todayStats }
}

export async function pushSettingsToCloud(
  db: Firestore,
  uid: string,
  settings: AppSettings
): Promise<void> {
  await setDoc(settingsDocRef(db, uid), settings, { merge: true })
}

export async function pushRssSourcesToCloud(
  db: Firestore,
  uid: string,
  envelope: RssSourcesEnvelope
): Promise<void> {
  await setDoc(
    rssDocRef(db, uid),
    {
      sources: envelope.sources.slice(0, MAX_RSS_SOURCES),
      version: envelope.version,
      updatedAt: envelope.updatedAt,
    },
    { merge: true }
  )
}

export async function pushDailyStatsToCloud(
  db: Firestore,
  uid: string,
  stats: DailyStats
): Promise<void> {
  await setDoc(dailyStatsDocRef(db, uid, stats.date), stats, { merge: true })
}
