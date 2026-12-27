import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { resolveClientFirebaseConfig } from '@/lib/firebase-config'

export interface FirebaseServices {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

let cachedServices: FirebaseServices | null = null
let cachedKey = ''

export function getFirebaseServices(): FirebaseServices | null {
  const config = resolveClientFirebaseConfig()
  if (!config) {
    return null
  }

  const key = `${config.projectId}:${config.apiKey}:${config.databaseId || '(default)'}`
  if (cachedServices && cachedKey === key) {
    return cachedServices
  }

  try {
    const app = getApps().length > 0 ? getApp() : initializeApp(config)
    const auth = getAuth(app)
    const db = config.databaseId ? getFirestore(app, config.databaseId) : getFirestore(app)
    cachedServices = { app, auth, db }
    cachedKey = key
    return cachedServices
  } catch {
    return null
  }
}

export function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  return provider
}

export function isMobileUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
}

export function resetFirebaseCacheForTests(): void {
  cachedServices = null
  cachedKey = ''
}
