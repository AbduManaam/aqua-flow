import { useEffect, useRef, useState } from 'react'
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore'
import { PushNotifications } from '@capacitor/push-notifications'
import { Capacitor } from '@capacitor/core'
import { api, auth, db } from './firebase'
import { logout, useAction, type Session } from './session'
import type { Product } from './store'

export function Account({ user }: Session) {
  const { error, busy, run, setError } = useAction()
  const [profile, update] = useState({ name: '', phone: '' })
  const [status, set] = useState('')
  const optedIn = useRef(false)
  useEffect(() => {
    const ref = doc(db, 'profiles', user.uid)
    getDoc(ref)
      .then((s) => {
        if (s.exists()) update({ name: s.get('name'), phone: s.get('phone') })
      })
      .catch(() => setError('Could not load your profile.'))
    if (!Capacitor.isNativePlatform()) return
    const registration = PushNotifications.addListener('registration', async ({ value }) => {
      // Android can deliver a cached FCM token as soon as this listener attaches.
      if (!optedIn.current || auth.currentUser?.uid !== user.uid) return
      try {
        const permission = await PushNotifications.checkPermissions()
        if (
          permission.receive !== 'granted' ||
          !optedIn.current ||
          auth.currentUser?.uid !== user.uid
        )
          return
        await api('device', { token: value })
        localStorage.setItem('pushOwner', user.uid)
        set('Device registered for notifications.')
      } catch {
        setError('Could not register this device.')
      }
    })
    const failed = PushNotifications.addListener('registrationError', () => {
      if (optedIn.current) setError('Push registration failed.')
      optedIn.current = false
    })
    return () => {
      optedIn.current = false
      void registration.then((h) => h.remove())
      void failed.then((h) => h.remove())
    }
  }, [user.uid])
  return (
    <section className="card">
      <h2>{user.email}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void run(async () => {
            await setDoc(doc(db, 'profiles', user.uid), { ...profile, name: profile.name.trim() })
            set('Profile saved.')
          })
        }}
      >
        <label>
          Name
          <input
            required
            minLength={2}
            maxLength={60}
            value={profile.name}
            onChange={(e) => update({ ...profile, name: e.target.value })}
          />
        </label>
        <label>
          Demo contact number
          <input
            required
            inputMode="numeric"
            pattern="[0-9]{10}"
            value={profile.phone}
            onChange={(e) => update({ ...profile, phone: e.target.value })}
          />
        </label>
        <button disabled={busy}>Save profile</button>
        <button
          type="button"
          className="muted"
          disabled={busy}
          onClick={() =>
            run(async () => {
              if (!Capacitor.isNativePlatform()) throw Error('Enable push on the Android app.')
              set('')
              optedIn.current = false
              if ((await PushNotifications.requestPermissions()).receive !== 'granted')
                throw Error('Notifications permission denied.')
              if (auth.currentUser?.uid !== user.uid) return
              optedIn.current = true
              try {
                await PushNotifications.register()
              } catch {
                optedIn.current = false
                throw Error('Push registration failed.')
              }
            })
          }
        >
          Enable order notifications
        </button>
        {status && <p role="status">{status}</p>}
        {error && <p role="alert">{error}</p>}
        <button type="button" className="plain" onClick={() => run(logout)}>
          Sign out
        </button>
      </form>
    </section>
  )
}
export function Booking({ uid, products }: { uid: string; products: Product[] }) {
  const { run, error, busy } = useAction()
  const [saved, set] = useState(false)
  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget,
          data = new FormData(form)
        void run(async () => {
          set(false)
          const date = new Date(String(data.get('date')))
          if (!(date.getTime() > Date.now())) throw Error('Choose a future time.')
          const issue = String(data.get('issue')).trim()
          if (issue.length < 5) throw Error('Describe the issue in at least five characters.')
          await addDoc(collection(db, 'serviceRequests'), {
            uid,
            sku: data.get('sku'),
            issue,
            date: Timestamp.fromDate(date),
            createdAt: serverTimestamp(),
            status: 'open',
          })
          set(true)
          form.reset()
        })
      }}
    >
      <h2>Schedule a visit</h2>
      <label>
        Product
        <select name="sku" required>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Preferred date and time
        <input name="date" type="datetime-local" required />
      </label>
      <label>
        How can we help?
        <textarea name="issue" required minLength={5} maxLength={500} />
      </label>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">Request received.</p>}
      <button disabled={busy}>Request service</button>
    </form>
  )
}
