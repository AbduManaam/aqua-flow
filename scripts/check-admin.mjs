// Exercise the same Admin SDK initialization used by the API, without creating accounts or records.
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { loadEnv } from 'vite'
import { services } from '../server/db.ts'

let step = 'configuration'
let firestore
try {
  const hosted = process.argv.includes('--hosted')
  const env = hosted ? process.env : loadEnv('development', process.cwd(), '')
  const project = env.VITE_FIREBASE_PROJECT_ID
  const path = env.GOOGLE_APPLICATION_CREDENTIALS
  const inline = env.FIREBASE_ADMIN_JSON
  if (
    project !== 'aquaflow-c504d' ||
    env.FIRESTORE_EMULATOR_HOST ||
    env.FIREBASE_AUTH_EMULATOR_HOST
  )
    throw Error()
  if (hosted ? !inline || path : !path || inline) throw Error()
  const credential = JSON.parse(hosted ? inline : readFileSync(path, 'utf8'))
  if (
    credential.type !== 'service_account' ||
    credential.project_id !== project ||
    !credential.client_email.endsWith('@' + project + '.iam.gserviceaccount.com') ||
    credential.token_uri !== 'https://oauth2.googleapis.com/token' ||
    (credential.universe_domain && credential.universe_domain !== 'googleapis.com')
  )
    throw Error()
  process.env.VITE_FIREBASE_PROJECT_ID = project
  if (!hosted) process.env.GOOGLE_APPLICATION_CREDENTIALS = path
  step = 'SDK initialization'
  const { db, auth } = services()
  firestore = db
  step = 'Auth lookup'
  // A successful lookup of a random, absent UID returns a specific SDK error.
  const missing = await auth.getUser(randomUUID()).then(
    () => false,
    (e) => e.code === 'auth/user-not-found',
  )
  if (!missing) throw Error()
  step = 'Firestore read'
  const [product, price] = await db.getAll(db.doc('products/af-001'), db.doc('wholesale/af-001'))
  if (
    !product.exists ||
    !price.exists ||
    !product.get('active') ||
    price.get('wholesalePaise') !== Math.floor(product.get('retailPaise') * 0.8)
  )
    throw Error()
  console.log('PASS Firebase Admin Auth and Firestore reads', hosted ? '(hosted)' : '(local)')
} catch {
  console.error('Firebase Admin check failed at ' + step)
  process.exitCode = 1
} finally {
  if (firestore)
    await firestore.terminate().catch(() => {
      process.exitCode = 1
    })
}
