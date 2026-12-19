import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'
import { beforeAll, afterAll, it } from 'vitest'

let env: RulesTestEnvironment
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-aquaflow',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
  await env.withSecurityRulesDisabled(async (ctx) => {
    for (const [path, record] of Object.entries({
      'access/admin': { role: 'admin' },
      'access/dealer': { role: 'dealer', decision: 'approved' },
      'access/pending': { role: 'dealer', decision: 'pending' },
      'access/rejected': { role: 'dealer', decision: 'rejected' },
      'products/af-001': { active: true },
      'wholesale/af-001': { wholesalePaise: 100 },
      'orders/o': { uid: 'a' },
    }))
      await setDoc(doc(ctx.firestore(), path), record)
  })
}, 30000)
afterAll(async () => env?.cleanup())
const client = (uid: string) => env.authenticatedContext(uid).firestore()
it('blocks anonymous catalog reads', async () => {
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'products/af-001')))
})
it('restricts the role directory and prevents all client role changes', async () => {
  for (const uid of ['a', 'pending', 'dealer', 'rejected']) {
    await assertFails(getDocs(collection(client(uid), 'access')))
    await assertFails(getDoc(doc(client(uid), 'access/admin')))
    await assertFails(setDoc(doc(client(uid), 'access/' + uid), { role: 'admin' }))
  }
  await assertSucceeds(getDocs(collection(client('admin'), 'access')))
  await assertFails(
    setDoc(doc(client('admin'), 'access/pending'), { role: 'dealer', decision: 'approved' }),
  )
})
it('protects service-only collections from all client roles', async () => {
  for (const uid of ['a', 'dealer', 'admin']) {
    for (const path of ['deliveries/o-email', 'attempts/o', 'payments/p', 'devices/a']) {
      await assertFails(getDoc(doc(client(uid), path)))
      await assertFails(setDoc(doc(client(uid), path), { uid }))
    }
  }
})
it('isolates wholesale prices', async () => {
  for (const uid of ['a', 'pending', 'rejected'])
    await assertFails(getDoc(doc(client(uid), 'wholesale/af-001')))
  for (const uid of ['admin', 'dealer'])
    await assertSucceeds(getDoc(doc(client(uid), 'wholesale/af-001')))
})
it('disallows self assignment and client orders', async () => {
  for (const path of [
    'access/a',
    'orders/o',
    'payments/pay_X',
    'attempts/a',
    'products/af-001',
    'devices/a',
  ])
    await assertFails(setDoc(doc(client('a'), path), { role: 'admin' }))
})
it('limits orders to the owner or administrator', async () => {
  await assertSucceeds(getDocs(query(collection(client('a'), 'orders'), where('uid', '==', 'a'))))
  await assertFails(getDocs(collection(client('a'), 'orders')))
  await assertFails(getDoc(doc(client('b'), 'orders/o')))
  await assertSucceeds(getDocs(collection(client('admin'), 'orders')))
})
it('validates profile fields and ownership', async () => {
  const profile = { name: 'Demo Buyer', phone: '0000000000' }
  await assertSucceeds(setDoc(doc(client('a'), 'profiles/a'), profile))
  await assertFails(setDoc(doc(client('a'), 'profiles/a'), { ...profile, role: 'admin' }))
  await assertFails(getDoc(doc(client('b'), 'profiles/a')))
})
it('only permits new future bookings for the owner', async () => {
  const booking = {
    issue: 'Change filter',
    date: Timestamp.fromMillis(Date.now() + 86400000),
    createdAt: serverTimestamp(),
    uid: 'a',
    sku: 'af-001',
    status: 'open',
  }
  const ref = doc(client('a'), 'serviceRequests/s')
  await assertFails(setDoc(ref, { ...booking, issue: '' }))
  await assertFails(setDoc(ref, { ...booking, date: Timestamp.fromMillis(1) }))
  await assertFails(setDoc(ref, { ...booking, uid: 'b' }))
  await assertSucceeds(setDoc(ref, booking))
  await assertFails(setDoc(ref, { ...booking, status: 'resolved' }))
})
