import { useEffect, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { Droplets, LogOut } from 'lucide-react'
import { api, auth, configured, db } from './firebase'
import { dealer, type Access } from './store'
import './theme.css'

export function Brand() {
  return (
    <div className="brand">
      <span>
        <Droplets size={23} />
      </span>
      Aqua Flow
    </div>
  )
}
export function failure(e: unknown) {
  if (e instanceof Error && !e.message.startsWith('Firebase')) return e.message
  return 'Check your details, permissions and connection.'
}
export function useRecords<T>(path: string, uid?: string) {
  const [state, set] = useState<{ rows: T[]; error?: string; loading: boolean }>({
    rows: [],
    loading: true,
  })
  useEffect(() => {
    if (!path || !configured) {
      set({ rows: [], loading: false })
      return
    }
    const ref = collection(db, path)
    return onSnapshot(
      uid ? query(ref, where('uid', '==', uid)) : ref,
      (snap) => {
        const docs = snap.docs.map(
          (d) => ({ ...d.data(), id: d.id }) as unknown as T & { createdAt?: { seconds: number } },
        )
        set({
          rows: docs.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)),
          loading: false,
        })
      },
      () =>
        set({
          rows: [],
          error: 'Unable to load ' + path + '. Check access or connectivity.',
          loading: false,
        }),
    )
  }, [path, uid])
  return state
}
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(failure(e))
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, setError }
}
export type Session = { user: User; access: Access }
export async function logout() {
  if (localStorage.getItem('pushOwner') === auth.currentUser?.uid) {
    await api('device', { token: null })
    localStorage.removeItem('pushOwner')
  }
  await signOut(auth)
}
export function Gate({
  admin = false,
  children,
  preview,
}: {
  admin?: boolean
  children: (s: Session) => ReactNode
  preview?: ReactNode
}) {
  const [user, setUser] = useState<User | null | undefined>(configured ? undefined : null)
  const [access, setAccess] = useState<Access>()
  const [mode, setMode] = useState<'customer' | 'dealer'>(
    localStorage.getItem('portal') === 'dealer' ? 'dealer' : 'customer',
  )
  const [register, toggle] = useState(false)
  const [browsing, browse] = useState(false)
  const [denied, deny] = useState(false)
  const { run, busy, error } = useAction()
  useEffect(() => {
    if (!configured) return
    return onAuthStateChanged(auth, (u) => {
      if (u) toggle(false)
      setAccess(undefined)
      deny(false)
      setUser(u)
    })
  }, [])
  useEffect(() => {
    if (!user) return
    return onSnapshot(
      doc(db, 'access', user.uid),
      (snapshot) =>
        setAccess(snapshot.exists() ? (snapshot.data() as Access) : { role: 'customer' }),
      () => {
        setAccess(undefined)
        deny(true)
      },
    )
  }, [user])
  if (user === undefined || (user && !access && !denied))
    return (
      <main className="gate">
        <Brand />
        Checking access…
      </main>
    )
  if (
    user &&
    access &&
    (admin
      ? access.role === 'admin'
      : mode === 'dealer'
        ? dealer(access)
        : access.role === 'customer')
  ) {
    return <div key={user.uid}>{children({ user, access })}</div>
  }
  if (!user && browsing && preview)
    return (
      <>
        <button className="preview" onClick={() => browse(false)}>
          Catalog preview · Return to sign in
        </button>
        {preview}
      </>
    )
  return (
    <main className="gate">
      <section className="card login">
        <Brand />
        <h1>{admin ? 'Operations desk' : register ? 'Create account' : 'Welcome back'}</h1>
        {user ? (
          <>
            <p>
              {denied
                ? 'Unable to read access. Check Firestore rules.'
                : admin
                  ? 'Administrator access required.'
                  : access?.decision === 'pending'
                    ? 'Your dealer application is awaiting approval.'
                    : access?.decision === 'rejected'
                      ? 'Dealer application rejected.'
                      : mode === 'dealer'
                        ? 'Apply for wholesale access for this account.'
                        : 'Use the dealer login for this account.'}
            </p>
            {!admin && mode === 'dealer' && access?.role === 'customer' && (
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await api('apply', {})
                  })
                }
              >
                Apply as dealer
              </button>
            )}
            <button className="muted" onClick={() => run(logout)}>
              <LogOut size={16} /> Sign out
            </button>
          </>
        ) : (
          <>
            {!admin && (
              <div className="tabs">
                {(['customer', 'dealer'] as const).map((x) => (
                  <button key={x} className={mode === x ? '' : 'plain'} onClick={() => setMode(x)}>
                    {x}
                  </button>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const form = new FormData(e.currentTarget)
                const email = String(form.get('email')).trim(),
                  password = String(form.get('password'))
                void run(async () => {
                  if (!admin) localStorage.setItem('portal', mode)
                  if (register) {
                    await createUserWithEmailAndPassword(auth, email, password)
                    if (mode === 'dealer') await api('apply', {})
                  } else await signInWithEmailAndPassword(auth, email, password)
                })
              }}
            >
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete={register ? 'new-password' : 'current-password'}
                  minLength={6}
                  required
                  placeholder="At least 6 characters"
                />
              </label>
              <button disabled={busy || !configured}>
                {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
              </button>
            </form>
            {!configured && (
              <p className="notice">
                Firebase setup pending. Sign-in is unavailable in this build.
              </p>
            )}
            {!admin && (
              <button className="plain" onClick={() => toggle(!register)}>
                {register ? 'Already registered? Sign in' : 'Create an account'}
              </button>
            )}
            {preview && (
              <button className="muted" onClick={() => browse(true)}>
                Browse demo catalog
              </button>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  )
}
