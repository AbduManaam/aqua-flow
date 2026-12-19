// Only read public project metadata and test that an unauthenticated catalog read is denied.
import { readFileSync } from 'node:fs'
import { loadEnv } from 'vite'

const env = loadEnv('production', process.cwd(), 'VITE_FIREBASE_')
const { project_info: android } = JSON.parse(readFileSync('android/app/google-services.json', 'utf8'))
const id = env.VITE_FIREBASE_PROJECT_ID
if (
  !id ||
  id !== android.project_id ||
  !env.VITE_FIREBASE_API_KEY ||
  !env.VITE_FIREBASE_APP_ID?.startsWith('1:' + android.project_number + ':web:') ||
  env.VITE_FIREBASE_MESSAGING_SENDER_ID !== android.project_number
) {
  throw Error('Use matching Android and web settings before connecting.')
}
const key = encodeURIComponent(env.VITE_FIREBASE_API_KEY)
const get = (url) => fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) })

try {
  const response = await get('https://identitytoolkit.googleapis.com/v1/projects?key=' + key)
  const data = await response.json()
  const matches =
    response.ok &&
    String(data.projectId) === String(android.project_number) &&
    data.authorizedDomains?.includes(env.VITE_FIREBASE_AUTH_DOMAIN)
  console.log('Auth project and domain', response.status, matches ? 'matched' : 'unverified')
  if (!matches) process.exitCode = 1
  else {
    const url = 'https://firestore.googleapis.com/v1/projects/' + id + '/databases/(default)/documents/'
    const read = await get(url + 'products/af-001?mask.fieldPaths=active&key=' + key)
    const denied = read.status === 403 && (await read.json()).error?.status === 'PERMISSION_DENIED'
    console.log('Anonymous product read', read.status, denied ? 'denied' : 'review needed')
    if (!denied) process.exitCode = 1
  }
} catch {
  console.error('Firebase read-only check unavailable. Check network and public client settings.')
  process.exitCode = 1
}
