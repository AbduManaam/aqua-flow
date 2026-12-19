import { getApps, initializeApp, cert, applicationDefault } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getAuth } from 'firebase-admin/auth'
export function services() {
  const credentials = process.env.FIREBASE_ADMIN_JSON
  const app =
    getApps()[0] ??
    initializeApp({
      ...(process.env.FIRESTORE_EMULATOR_HOST
        ? {}
        : { credential: credentials ? cert(JSON.parse(credentials)) : applicationDefault() }),
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    })
  return { db: getFirestore(app), auth: getAuth(app) }
}
