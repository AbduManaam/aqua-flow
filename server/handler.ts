import type { IncomingMessage, ServerResponse } from 'node:http'
import { FieldValue } from 'firebase-admin/firestore'
import { services } from './db.ts'
import { checkout, verify } from './payments.ts'
import { alerts } from './alerts.ts'
import { cleanText, Problem, requireValue, validTransition } from '../src/store.ts'

type Req = IncomingMessage & { body?: any }
export default async function handle(req: Req, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  const origin = req.headers.origin
  if (
    origin &&
    ['https://localhost', 'http://localhost:5173', 'http://localhost:5174'].includes(origin)
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  }
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  try {
    requireValue(req.method === 'POST', 'POST required.', 405)
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
    requireValue(token, 'Please sign in.', 401)
    const { auth, db } = services()
    const user = await auth.verifyIdToken(token, true).catch(() => null)
    requireValue(user, 'Sign in again.', 401)
    const uid = user.uid
    const action = req.url?.split('?')[0].split('/').pop()
    const body = req.body
    requireValue(
      body && typeof body === 'object' && JSON.stringify(body).length <= 20000,
      'Invalid request.',
    )
    let result: object = { ok: true }
    const access = db.doc('access/' + uid)
    if (action === 'apply') {
      await db.runTransaction(async (tx) => {
        requireValue(!(await tx.get(access)).exists, 'Application already recorded.', 409)
        tx.create(access, {
          role: 'dealer',
          decision: 'pending',
          email: user.email ?? '',
          createdAt: FieldValue.serverTimestamp(),
        })
      })
    } else if (action === 'checkout') {
      result = await checkout(db, uid, body)
    } else if (action === 'verify') {
      const receipt = await verify(db, uid, body)
      if (receipt.created) await alerts(db, uid, receipt.orderId)
      result = { orderId: receipt.orderId }
    } else if (action === 'device') {
      const ref = db.doc('devices/' + uid)
      if (body.token === null) await ref.delete()
      else await ref.set({ token: cleanText(body.token, 20, 4096) })
    } else if (action === 'status' || action === 'decide') {
      await db.runTransaction(async (tx) => {
        requireValue(
          (await tx.get(access)).get('role') === 'admin',
          'Administrator access required.',
          403,
        )
        requireValue(typeof body.id === 'string' && /^[\w-]{1,128}$/.test(body.id), 'Invalid record.')
        if (action === 'decide') {
          const target = db.doc('access/' + body.id)
          const applicant = (await tx.get(target)).data()
          requireValue(
            applicant?.role === 'dealer' &&
              applicant.decision === 'pending' &&
              ['approved', 'rejected'].includes(body.decision),
            'Invalid decision.',
            409,
          )
          tx.update(target, { decision: body.decision, decidedAt: FieldValue.serverTimestamp() })
        } else {
          const type = body.type
          requireValue(type === 'orders' || type === 'serviceRequests', 'Invalid collection.')
          const target = db.doc(type + '/' + body.id)
          const prior = (await tx.get(target)).get('status')
          requireValue(validTransition(type, prior, body.status), 'Invalid status change.', 409)
          tx.update(target, { status: body.status })
        }
      })
    } else throw new Problem('Unknown operation.', 404)
    res.end(JSON.stringify(result))
  } catch (error) {
    const known = error instanceof Problem
    res.statusCode = known ? error.status : 503
    res.end(
      JSON.stringify({
        error: known ? error.message : 'Service unavailable. Check the connection and configuration.',
      }),
    )
  }
}
