'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth'
import {
  createGoogleProvider,
  getFirebaseServices,
  isMobileUserAgent,
  type FirebaseServices,
} from '@/lib/firebase'

const subscribeHydration = () => () => {}

interface AuthContextValue {
  isConfigured: boolean
  user: User | null
  authLoading: boolean
  authError: string | null
  services: FirebaseServices | null
  signInWithGoogle: () => Promise<void>
  signOutUser: () => Promise<void>
  clearAuthError: () => void
}

const AuthContext = createContext<AuthContextValue>({
  isConfigured: false,
  user: null,
  authLoading: false,
  authError: null,
  services: null,
  signInWithGoogle: async () => {},
  signOutUser: async () => {},
  clearAuthError: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false)
  const services = useMemo(() => (hydrated ? getFirebaseServices() : null), [hydrated])

  const [user, setUser] = useState<User | null>(null)
  const [resolvedForUidCheck, setResolvedForUidCheck] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    if (!services) {
      return
    }

    // Complete redirect sign-in flows gracefully (mobile / popup-blocked fallback).
    void getRedirectResult(services.auth).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : '登录回跳处理失败'
      setAuthError(message)
    })

    const unsubscribe = onAuthStateChanged(services.auth, (nextUser) => {
      setUser(nextUser)
      setResolvedForUidCheck(true)
    })

    return () => {
      unsubscribe()
    }
  }, [services])

  const signInWithGoogle = useCallback(async () => {
    if (!services) {
      setAuthError('当前未配置 Firebase 环境变量，应用处于本地访客模式。')
      return
    }

    setAuthError(null)
    const provider = createGoogleProvider()

    try {
      if (isMobileUserAgent()) {
        await signInWithRedirect(services.auth, provider)
        return
      }
      await signInWithPopup(services.auth, provider)
    } catch (error: unknown) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : ''

      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(services.auth, provider)
          return
        } catch (redirectError: unknown) {
          setAuthError(redirectError instanceof Error ? redirectError.message : '重定向登录失败')
          return
        }
      }

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return
      }

      setAuthError(error instanceof Error ? error.message : 'Google 登录失败')
    }
  }, [services])

  const signOutUser = useCallback(async () => {
    if (!services) return
    setAuthError(null)
    try {
      await signOut(services.auth)
    } catch (error: unknown) {
      setAuthError(error instanceof Error ? error.message : '退出登录失败')
    }
  }, [services])

  const clearAuthError = useCallback(() => setAuthError(null), [])

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: services !== null,
      user: services ? user : null,
      authLoading: services !== null && !resolvedForUidCheck,
      authError,
      services,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
    }),
    [services, user, resolvedForUidCheck, authError, signInWithGoogle, signOutUser, clearAuthError]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}
