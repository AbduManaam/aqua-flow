import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import {
  address,
  items,
  quote,
  requireValue,
  type Access,
  type Product,
  type Address,
  type Line,
} from '../src/store.ts'

export function keys() {
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env
  requireValue(id?.startsWith('rzp_test_') && secret, 'Test payments are not configured.', 503)
  return { id: id!, secret }
}
export function validSignature(order: string, payment: string, signature: string, secret: string) {
  const expected = createHmac('sha256', secret)
    .update(order + '|' + payment)
    .digest()
  return (
    typeof signature === 'string' &&
    /^[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(expected, Buffer.from(signature, 'hex'))
  )
}
async function gateway(path: string, body?: object) {
  const { id, secret } = keys()
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    headers: {
      Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64'),
      'Content-Type': 'application/json',
    },
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  })
  requireValue(response.ok, 'Payment provider unavailable. Check payment status before retrying.', 503)
  return response.json()
}
type Request = { requestKey: string; lines: Line[]; address: Address; expectedAmount: number }
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
export async function checkout(db: Firestore, uid: string, body: Request) {
  const { id: key } = keys()
  requireValue(
    typeof body.requestKey === 'string' && /^[\w-]{16,64}$/.test(body.requestKey),
    'Invalid checkout key.',
  )
  const lines = items(body.lines)
  const delivery = address(body.address)
  const attemptId = hash(uid + ':' + body.requestKey).slice(0, 36)
  const fingerprint = hash(JSON.stringify({ lines, delivery, amount: body.expectedAmount }))
  const ref = db.doc('attempts/' + attemptId)
  const reserved = await db.runTransaction(async (tx) => {
    const access = (await tx.get(db.doc('access/' + uid))).data() as Access | undefined
    const existing = (await tx.get(ref)).data()
    if (existing) {
      requireValue(
        existing.uid === uid && existing.fingerprint === fingerprint && existing.state === 'ready',
        'Checkout already used or in progress.',
        409,
      )
      return { amount: existing.amount, provider: existing.provider }
    }
    const records = await tx.getAll(...lines.map((line) => db.doc('products/' + line.sku)))
    const products = records.filter((d) => d.exists).map((d) => ({ ...d.data(), id: d.id }) as Product)
    const prices =
      access?.role === 'dealer'
        ? await tx.getAll(...lines.map((line) => db.doc('wholesale/' + line.sku)))
        : []
    const cart = quote(
      lines,
      products,
      access ?? { role: 'customer' },
      Object.fromEntries(prices.map((p) => [p.id, p.get('wholesalePaise')])),
    )
    requireValue(cart.amount === body.expectedAmount, 'Prices changed. Review your cart.', 409)
    tx.create(ref, {
      uid,
      ...cart,
      delivery,
      fingerprint,
      state: 'creating',
      createdAt: FieldValue.serverTimestamp(),
    })
    return { amount: cart.amount, provider: null }
  })
  const { amount } = reserved
  let provider = reserved.provider
  if (!provider) {
    const order = await gateway('orders', { amount, currency: 'INR', receipt: attemptId })
    requireValue(
      order.id && order.amount === amount && order.currency === 'INR',
      'Invalid provider response.',
      503,
    )
    provider = order.id
    await ref.update({ provider, state: 'ready' })
  }
  return { attemptId, order_id: provider, amount, key, currency: 'INR' }
}
type Verification = { attemptId: string; razorpay_payment_id: string; razorpay_signature: string }
export function checkCapture(
  payment: { order_id: string; amount: number; currency: string; status: string },
  provider: string,
  amount: number,
) {
  requireValue(
    payment.order_id === provider && payment.amount === amount && payment.currency === 'INR',
    'Payment details do not match.',
    409,
  )
  requireValue(payment.status === 'captured', 'Awaiting payment capture. Retry verification only.', 409)
}
export async function verify(db: Firestore, uid: string, body: Verification) {
  const { attemptId, razorpay_payment_id: pid, razorpay_signature: sig } = body
  requireValue(
    typeof attemptId === 'string' &&
      /^[a-f0-9]{36}$/.test(attemptId) &&
      typeof pid === 'string' &&
      /^pay_[a-zA-Z0-9]+$/.test(pid),
    'Invalid payment reference.',
  )
  const ref = db.doc('attempts/' + attemptId)
  const attempt = (await ref.get()).data()
  requireValue(attempt?.uid === uid && attempt.provider, 'Invalid checkout.', 403)
  requireValue(
    validSignature(attempt.provider, pid, sig, keys().secret),
    'Payment signature rejected.',
    403,
  )
  if (attempt.state !== 'paid')
    checkCapture(await gateway('payments/' + pid), attempt.provider, attempt.amount)
  return db.runTransaction(async (tx) => {
    const payment = db.doc('payments/' + pid)
    const current = (await tx.get(ref)).data()!
    if (current.state === 'paid') {
      requireValue(current.paymentId === pid, 'Payment conflict.', 409)
      return { orderId: attemptId, created: false }
    }
    requireValue(
      current.state === 'ready' && !(await tx.get(payment)).exists,
      'Payment already recorded.',
      409,
    )
    const { lines, amount, currency, buyerType, delivery } = current
    tx.create(db.doc('orders/' + attemptId), {
      uid,
      lines,
      amount,
      currency,
      buyerType,
      delivery,
      status: 'paid',
      createdAt: FieldValue.serverTimestamp(),
    })
    tx.create(payment, { orderId: attemptId })
    tx.update(ref, { state: 'paid', paymentId: pid })
    return { orderId: attemptId, created: true }
  })
}
