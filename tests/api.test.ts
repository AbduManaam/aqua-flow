import { it, expect, vi, afterEach } from 'vitest'
import { createHmac, randomUUID } from 'node:crypto'
import { validSignature, checkCapture, keys } from '../server/payments'
import type { Firestore } from 'firebase-admin/firestore'
import { alerts } from '../server/alerts'
const push = vi.hoisted(() => vi.fn())
vi.mock('firebase-admin/messaging', () => ({ getMessaging: () => ({ send: push }) }))
afterEach(() => {
  push.mockReset()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})
it('routes all three alerts only to the authorized fixture buyer and deduplicates concurrent calls', async () => {
  const destinations = {
    ENABLE_DEMO_ALERTS: 'true',
    DEMO_BUYER_UID: 'fixture-buyer',
    DEMO_EMAIL: 'fixture@example.test',
    DEMO_SMS: '+10000000000',
    EMAILJS_SERVICE_ID: 'fixture-service',
    EMAILJS_TEMPLATE_ID: 'fixture-template',
    EMAILJS_PUBLIC_KEY: 'fixture-public',
    EMAILJS_PRIVATE_KEY: 'fixture-private',
    TEXTBEE_API_KEY: 'fixture-gateway',
    TEXTBEE_DEVICE_ID: 'fixture-device',
  }
  for (const [key, value] of Object.entries(destinations)) vi.stubEnv(key, value)
  const states = new Map<string, string>()
  const db = {
    doc: (path: string) => ({
      create: async () => {
        if (states.has(path)) throw Error('Already reserved')
        states.set(path, 'pending')
      },
      get: async () => ({
        get: () => (path === 'devices/fixture-buyer' ? 'fixture-token' : undefined),
      }),
      update: async ({ state }: { state: string }) => states.set(path, state),
    }),
  } as unknown as Firestore
  const http = vi.fn(
    async (_url: string, _request: RequestInit) => new Response(null, { status: 200 }),
  )
  vi.stubGlobal('fetch', http)
  await alerts(db, 'other', 'other-order')
  expect(http).not.toHaveBeenCalled()
  expect(push).not.toHaveBeenCalled()
  await Promise.all([alerts(db, 'fixture-buyer', 'sample'), alerts(db, 'fixture-buyer', 'sample')])
  const message = 'Aqua Flow • Test order sample confirmed.'
  expect(push).toHaveBeenCalledTimes(1)
  expect(push).toHaveBeenCalledWith({
    token: 'fixture-token',
    notification: { title: 'Aqua Flow', body: message },
  })
  expect(http).toHaveBeenCalledTimes(2)
  const payload = (url: string) =>
    JSON.parse(String(http.mock.calls.find(([endpoint]) => endpoint === url)?.[1].body))
  expect(payload('https://api.emailjs.com/api/v1.0/email/send').template_params).toEqual({
    to_email: destinations.DEMO_EMAIL,
    message,
  })
  expect(payload('https://api.textbee.dev/api/v1/gateway/devices/fixture-device/send-sms')).toEqual(
    {
      recipients: [destinations.DEMO_SMS],
      message,
    },
  )
  for (const channel of ['push', 'sms', 'email']) {
    expect(states.get('deliveries/sample-' + channel)).toBe('accepted')
    expect(states.get('deliveries/other-order-' + channel)).toBe('disabled')
  }
})
it('isolates alert failures, disables unapproved sends and skips duplicate dispatch', async () => {
  const records = new Map<string, string>()
  const db = {
    doc: (id: string) => ({
      create: async () => {
        if (records.has(id)) throw Error('Duplicate')
        records.set(id, 'pending')
      },
      get: async () => ({ get: () => undefined }),
      update: async ({ state }: { state: string }) => records.set(id, state),
    }),
  } as unknown as Firestore
  const send = vi.fn(
    async (url: string) => new Response(null, { status: url.includes('emailjs') ? 200 : 503 }),
  )
  vi.stubGlobal('fetch', send)
  for (const key of [
    'DEMO_EMAIL',
    'DEMO_SMS',
    'TEXTBEE_API_KEY',
    'TEXTBEE_DEVICE_ID',
    'EMAILJS_PRIVATE_KEY',
    'DEMO_BUYER_UID',
  ])
    vi.stubEnv(key, 'test')
  vi.stubEnv('ENABLE_DEMO_ALERTS', 'false')
  await alerts(db, 'test', 'disabled')
  vi.stubEnv('ENABLE_DEMO_ALERTS', 'true')
  await alerts(db, 'other', 'other')
  expect(send).not.toHaveBeenCalled()
  await alerts(db, 'test', 'first')
  await alerts(db, 'test', 'first')
  expect(send).toHaveBeenCalledTimes(2)
  expect(records.get('deliveries/first-email')).toBe('accepted')
  expect(records.get('deliveries/first-sms')).toBe('failed')
  expect(records.get('deliveries/first-push')).toBe('disabled')
})
it('refuses non-test keys', () => {
  vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_live_example')
  vi.stubEnv('RAZORPAY_KEY_SECRET', randomUUID())
  expect(keys).toThrow()
})
it('binds the signature to the server order and payment', () => {
  const secret = randomUUID()
  const signature = createHmac('sha256', secret).update('order_A|pay_X').digest('hex')
  expect(validSignature('order_A', 'pay_X', signature, secret)).toBe(true)
  expect(validSignature('order_B', 'pay_X', signature, secret)).toBe(false)
  expect(validSignature('order_A', 'pay_Y', signature, secret)).toBe(false)
  expect(validSignature('order_A', 'pay_X', 'invalid', secret)).toBe(false)
})
it('requires exact order, capture state, amount and currency', () => {
  const valid = { order_id: 'order_A', status: 'captured', amount: 10000, currency: 'INR' }
  expect(() => checkCapture(valid, 'order_A', 10000)).not.toThrow()
  for (const change of [
    { status: 'authorized' },
    { order_id: 'order_B' },
    { amount: 9 },
    { currency: 'USD' },
  ]) {
    expect(() => checkCapture({ ...valid, ...change }, 'order_A', 10000)).toThrow()
  }
})
