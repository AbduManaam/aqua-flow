import { getMessaging } from 'firebase-admin/messaging'
import type { Firestore } from 'firebase-admin/firestore'

async function send(url: string, body: object, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw Error('Provider rejected alert')
}
export async function alerts(db: Firestore, uid: string, orderId: string) {
  const env = process.env
  const message = 'Aqua Flow • Test order ' + orderId + ' confirmed.'
  const channels = {
    push: async () => {
      const token = (await db.doc('devices/' + uid).get()).get('token')
      if (!token) return false
      await getMessaging().send({ token, notification: { title: 'Aqua Flow', body: message } })
      return true
    },
    email: async () => {
      if (!env.DEMO_EMAIL || !env.EMAILJS_PRIVATE_KEY) return false
      await send('https://api.emailjs.com/api/v1.0/email/send', {
        service_id: env.EMAILJS_SERVICE_ID,
        template_id: env.EMAILJS_TEMPLATE_ID,
        user_id: env.EMAILJS_PUBLIC_KEY,
        accessToken: env.EMAILJS_PRIVATE_KEY,
        template_params: { to_email: env.DEMO_EMAIL, message },
      })
      return true
    },
    sms: async () => {
      if (!env.DEMO_SMS || !env.TEXTBEE_API_KEY) return false
      await send(
        'https://api.textbee.dev/api/v1/gateway/devices/' + env.TEXTBEE_DEVICE_ID + '/send-sms',
        { recipients: [env.DEMO_SMS], message },
        { 'x-api-key': env.TEXTBEE_API_KEY },
      )
      return true
    },
  }
  await Promise.allSettled(
    Object.entries(channels).map(async ([channel, dispatch]) => {
      const ref = db.doc('deliveries/' + orderId + '-' + channel)
      await ref.create({ orderId, channel, state: 'pending' })
      let state = 'disabled'
      try {
        if (env.ENABLE_DEMO_ALERTS === 'true' && uid === env.DEMO_BUYER_UID && (await dispatch()))
          state = 'accepted'
      } catch {
        state = 'failed'
      }
      await ref.update({ state })
    }),
  )
}
