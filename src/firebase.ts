import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const env = import.meta.env
const local = env.DEV && env.VITE_EMULATORS === 'true'
const config = local
  ? { projectId: 'demo-aquaflow', apiKey: 'demo-only', appId: 'demo-aquaflow' }
  : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    }
export const configured = Boolean(config.apiKey && config.projectId && config.appId)
const app = configured ? initializeApp(config) : undefined
export const auth = app ? getAuth(app) : null!
export const db = app ? getFirestore(app) : null!
if (local) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
export async function api<T = unknown>(path: string, body: object): Promise<T> {
  const token = await auth.currentUser?.getIdToken()
  if (!token) throw Error('Sign in again.')
  const base = env.VITE_API_URL?.replace(/\/$/, '') || (env.DEV ? 'http://localhost:8787' : '')
  if (!env.DEV && location.hostname === 'localhost' && !base)
    throw Error('This build needs a configured API URL.')
  if (!env.DEV && base && !base.startsWith('https://')) throw Error('The API must use HTTPS.')
  const res = await fetch(base + '/api/' + path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  })
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('Check the API URL and server configuration.')
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Request unsuccessful.')
  return data
}
