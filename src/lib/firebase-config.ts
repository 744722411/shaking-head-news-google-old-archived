export interface FirebaseRuntimeConfig {
  apiKey: string
  projectId: string
  authDomain?: string
  appId?: string
  messagingSenderId?: string
  databaseId?: string
}

declare global {
  interface Window {
    __FIREBASE_RUNTIME_CONFIG__?: FirebaseRuntimeConfig | null
  }
}

function clean(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function buildFirebaseRuntimeConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): FirebaseRuntimeConfig | null {
  const apiKey = clean(env.NEXT_PUBLIC_FIREBASE_API_KEY)
  const projectId = clean(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID)

  if (!apiKey || !projectId) {
    return null
  }

  const config: FirebaseRuntimeConfig = { apiKey, projectId }
  const authDomain = clean(env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN)
  const appId = clean(env.NEXT_PUBLIC_FIREBASE_APP_ID)
  const messagingSenderId = clean(env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID)
  const databaseId = clean(env.NEXT_PUBLIC_FIREBASE_DATABASE_ID)

  if (authDomain) config.authDomain = authDomain
  if (appId) config.appId = appId
  if (messagingSenderId) config.messagingSenderId = messagingSenderId
  if (databaseId) config.databaseId = databaseId

  return config
}

export function serializeFirebaseRuntimeConfigScript(
  config: FirebaseRuntimeConfig | null
): string {
  const serialized = JSON.stringify(config)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  return `window.__FIREBASE_RUNTIME_CONFIG__=${serialized};`
}

export function resolveClientFirebaseConfig(): FirebaseRuntimeConfig | null {
  if (typeof window !== 'undefined' && window.__FIREBASE_RUNTIME_CONFIG__ !== undefined) {
    const injected = window.__FIREBASE_RUNTIME_CONFIG__
    if (injected && clean(injected.apiKey) && clean(injected.projectId)) {
      return injected
    }
    return null
  }

  // Fallback to static env references (for build-time config or unit tests).
  return buildFirebaseRuntimeConfigFromEnv({
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_DATABASE_ID: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID,
  })
}
