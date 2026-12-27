import { afterEach, describe, expect, it } from 'vitest'
import {
  buildFirebaseRuntimeConfigFromEnv,
  serializeFirebaseRuntimeConfigScript,
} from '@/lib/firebase-config'
import { getFirebaseServices, resetFirebaseCacheForTests } from '@/lib/firebase'

describe('Firebase runtime configuration', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
    resetFirebaseCacheForTests()
  })

  it('returns null without throwing when Firebase env vars are missing', () => {
    delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY
    delete process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    delete process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
    delete process.env.NEXT_PUBLIC_FIREBASE_APP_ID

    expect(buildFirebaseRuntimeConfigFromEnv(process.env)).toBeNull()
    expect(getFirebaseServices()).toBeNull()
  })

  it('escapes "<" as "\\u003c" in serialized runtime config script', () => {
    const script = serializeFirebaseRuntimeConfigScript({
      apiKey: 'demo</script><script>alert(1)',
      projectId: 'my-project',
    })

    expect(script).toContain('window.__FIREBASE_RUNTIME_CONFIG__=')
    expect(script).not.toContain('</script>')
    expect(script).toContain('\\u003c/script>')
    expect(script).toContain('\\u003cscript>')
  })
})
