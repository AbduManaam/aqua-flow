import { chromium, type Page } from 'playwright-core'
import { createServer } from 'vite'
import { randomUUID, createHmac } from 'node:crypto'
import assert from 'node:assert/strict'
import { seedCatalog } from '../scripts/seed-catalog.ts'
import { services } from '../server/db.ts'
import { existsSync, mkdirSync } from 'node:fs'
import { checkout, verify } from '../server/payments.ts'

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
Object.assign(process.env, {
  VITE_FIREBASE_PROJECT_ID: 'demo-aquaflow',
  VITE_EMULATORS: 'true',
  VITE_API_URL: 'http://localhost:8787',
  DEMO_BUYER_UID: 'disabled',
  ENABLE_DEMO_ALERTS: 'false',
  RAZORPAY_KEY_ID: 'rzp_test_fixture',
  RAZORPAY_KEY_SECRET: randomUUID(),
})
const { server } = await import('../server/local.ts')
const { auth, db } = services()
assert.equal(await seedCatalog(db), 50)
await assert.rejects(seedCatalog(db), { code: 6 })
const products = await db.collection('products').get()
const prices = await db.collection('wholesale').get()
assert.equal(products.size, 50)
assert.equal(prices.size, 50)
for (const product of products.docs) {
  const wholesale = prices.docs.find((p) => p.id === product.id)?.get('wholesalePaise')
  assert(wholesale > 0 && wholesale < product.get('retailPaise'))
}
console.log('PASS create-only seed, duplicate protection and all 50 wholesale prices')
const batch = db.batch()
const password = randomUUID()
for (const role of ['admin', 'customer', 'dealer', 'applicant']) {
  const user = await auth.createUser({ uid: role, email: role + '@example.test', password })
  if (role === 'admin') batch.set(db.doc('access/' + user.uid), { role })
}
await batch.commit()
mkdirSync('tmp', { recursive: true })
const apps = await Promise.all(
  ['development', 'admin'].map((mode, i) =>
    createServer({
      mode,
      server: { port: 5173 + i, strictPort: true, watch: null },
      cacheDir: 'tmp/vite-' + mode,
    }).then((s) => s.listen()),
  ),
)
const executablePath =
  process.env.CHROME_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
  ].find(existsSync)
const browser = await chromium.launch({ executablePath, headless: true })
async function login(page: Page, role: string, portal = role) {
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => console.error('Browser error:', error.message))
  await page.goto('http://localhost:' + (portal === 'admin' ? 5174 : 5173))
  if (portal !== 'admin') await page.getByText(portal, { exact: true }).click()
  await page.getByLabel('Email').fill(role + '@example.test')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}
const mobile = { viewport: { width: 390, height: 844 } }
const buyer = await browser.newPage(mobile)
const desk = await browser.newPage()
const dealer = await browser.newPage(mobile)
try {
  const denied = await browser.newPage()
  await login(denied, 'customer', 'admin')
  await denied.getByText('Administrator access required.').waitFor()
  const rejected = await browser.newPage(mobile)
  const token = await denied.evaluate(async () => {
    const { auth } = await import('/src/firebase.ts' as string)
    return auth.currentUser.getIdToken()
  })
  async function apiCheck(action: string, authToken: string, body: object, expected: number) {
    const res = await fetch('http://localhost:8787/api/' + action, {
      method: 'POST',
      headers: {
        ...(authToken ? { authorization: 'Bearer ' + authToken } : {}),
        'content-type': 'application/json',
        origin: 'https://untrusted.invalid',
      },
      body: JSON.stringify(body),
    })
    assert.equal(res.status, expected)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.equal(res.headers.get('access-control-allow-origin'), null)
    const text = await res.text()
    assert(!text.includes(password) && !text.includes(process.env.RAZORPAY_KEY_SECRET!))
    if (authToken) assert(!text.includes(authToken))
  }
  const forbiddenDecision = { id: 'applicant', decision: 'approved', role: 'admin', uid: 'admin' }
  await apiCheck('decide', '', forbiddenDecision, 401)
  await apiCheck('decide', 'invalid-token', forbiddenDecision, 401)
  await apiCheck('decide', token, forbiddenDecision, 403)
  await apiCheck('unknown', token, {}, 404)
  assert.equal((await fetch('http://localhost:8787/api/status')).status, 405)
  assert.equal((await db.doc('access/applicant').get()).exists, false)
  console.log(
    'PASS invalid and missing tokens, spoofed admin role, method, origin, cache and error redaction',
  )
  const forbidden = await fetch('http://localhost:8787/api/status', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'orders', id: 'o', status: 'shipped' }),
  })
  assert.equal(forbidden.status, 403)
  console.log('PASS customer denied in admin UI and API')
  await buyer.goto('http://localhost:5173')
  await buyer.getByLabel('Email').fill('customer@example.test')
  await buyer.getByLabel('Password').fill(randomUUID())
  await buyer.getByRole('button', { name: 'Sign in', exact: true }).click()
  await buyer.getByRole('alert').waitFor()
  await login(buyer, 'customer')
  await buyer.getByText('50 items').waitFor()
  await buyer.locator('.photo').first().waitFor()
  assert.equal(await buyer.locator('.photo').count(), 50)
  await buyer.evaluate(async () =>
    Promise.all(
      [
        ...new Set(
          Array.from(
            document.querySelectorAll('.photo'),
            (el) => getComputedStyle(el).backgroundImage,
          ),
        ),
      ].map(async (css) => {
        const image = new Image()
        image.src = css.slice(5, -2)
        await image.decode()
      }),
    ),
  )
  assert.equal(await buyer.evaluate(() => document.documentElement.scrollWidth), 390)
  await buyer.screenshot({ path: 'tmp/shop.png' })
  await buyer.getByText('Pearl Wall RO').click()
  await buyer.getByText('Continue to cart').click()
  await buyer.getByLabel('Add one Pearl Wall RO').click()
  await buyer.getByText('₹23,980').waitFor()
  await buyer.getByText('Continue to checkout').click()
  await buyer.locator('.map').click()
  await buyer.getByText(/13\./).first().waitFor()
  console.log('PASS catalog, product, cart total, map pin')
  await buyer.getByText('Profile', { exact: true }).click()
  await buyer.getByLabel('Name', { exact: true }).fill('Demo Buyer')
  await buyer.getByLabel('Demo contact number').fill('0000000000')
  await buyer.getByText('Save profile').click()
  await buyer.getByText('Profile saved.').waitFor()
  await buyer.reload()
  await buyer.getByText('Profile', { exact: true }).click()
  await buyer.locator('input[value="Demo Buyer"]').waitFor()
  console.log('PASS profile persists after reload')
  await login(desk, 'admin')
  await desk.getByText('No orders yet.').waitFor()
  const adminToken = await desk.evaluate(async () => {
    const { auth } = await import('/src/firebase.ts' as string)
    return auth.currentUser.getIdToken()
  })
  await apiCheck('status', adminToken, { id: 'bad/id', type: 'orders', status: 'paid' }, 400)
  await apiCheck('status', adminToken, { id: 'x', type: 'access', status: 'approved' }, 400)
  await buyer.getByText('Service', { exact: true }).click()
  await buyer.getByLabel('Preferred date and time').fill('2035-01-02T12:00')
  await buyer.getByLabel('How can we help?').fill('Replace the filter')
  await buyer.getByText('Request service').click()
  await desk.getByText('Service desk').click()
  await desk.getByText('Mark assigned').click()
  await buyer.getByText('assigned', { exact: true }).waitFor()
  await desk.getByText('Mark resolved').click()
  await buyer.getByText('resolved', { exact: true }).waitFor()
  console.log('PASS service booking and real-time assignment and resolution')
  await desk.getByText('Dealers', { exact: true }).click()
  await login(rejected, 'applicant', 'dealer')
  await rejected.getByText('Apply as dealer').click()
  await desk.getByText('Reject', { exact: true }).click()
  await rejected.getByText('Dealer application rejected.').waitFor()
  console.log('PASS dealer rejection')
  await login(dealer, 'dealer')
  await dealer.getByText('Apply as dealer').click()
  await desk.getByText('Approve', { exact: true }).click()
  await dealer.getByText('Wholesale pricing').waitFor()
  await dealer.getByText('Pearl Wall RO').click()
  await dealer.getByText('Set bulk quantity to 10').click()
  await dealer.getByText('Continue to cart').click()
  await dealer.getByText('₹95,920').waitFor()
  console.log('PASS dealer approval and wholesale cart')
  await desk.getByText('Orders', { exact: true }).click()
  await buyer.getByText('Orders', { exact: true }).click()
  const original = global.fetch
  // Substitute the payment network boundary only. Never contact Razorpay in this test.
  global.fetch = async (input, options) => {
    if (String(input).startsWith('https://api.razorpay.com/')) {
      if (String(input).endsWith('pay_bulk') || String(options?.body).includes('9592000')) {
        return Response.json({
          id: 'order_bulk',
          order_id: 'order_bulk',
          amount: 9592000,
          currency: 'INR',
          status: 'captured',
        })
      }
      return Response.json({
        id: 'order_fixture',
        order_id: 'order_fixture',
        amount: 1199000,
        currency: 'INR',
        status: 'captured',
      })
    }
    return original(input, options)
  }
  const request = {
    requestKey: randomUUID(),
    lines: [{ sku: 'af-001', quantity: 1 }],
    address: { text: 'Sample demo address', lat: 13, lng: 80 },
    expectedAmount: 1199000,
  }
  const intent = await checkout(db, 'customer', request)
  assert.deepEqual(await checkout(db, 'customer', request), intent)
  await assert.rejects(checkout(db, 'customer', { ...request, expectedAmount: 1 }))
  const evidence = {
    attemptId: intent.attemptId,
    razorpay_payment_id: 'pay_fixture',
    razorpay_signature: createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update('order_fixture|pay_fixture')
      .digest('hex'),
  }
  await assert.rejects(verify(db, 'dealer', evidence))
  const pair = await Promise.all([
    verify(db, 'customer', evidence),
    verify(db, 'customer', evidence),
  ])
  assert.equal(pair.filter((p) => p.created).length, 1)
  assert.equal((await db.collection('orders').get()).size, 1)
  await desk.getByText(intent.attemptId).waitFor()
  await buyer.getByText(intent.attemptId).waitFor()
  await apiCheck(
    'status',
    token,
    { type: 'orders', id: intent.attemptId, status: 'processing', uid: 'admin' },
    403,
  )
  assert.equal((await db.doc('orders/' + intent.attemptId).get()).get('status'), 'paid')
  await desk.getByText('Mark processing').click()
  await buyer.getByText('processing', { exact: true }).waitFor()
  console.log('PASS simulated provider, duplicate callback and synchronized order ID/status')
  await dealer.getByText('Orders', { exact: true }).click()
  await dealer.getByText('No orders yet.').waitFor()
  const bulk = await checkout(db, 'dealer', {
    ...request,
    requestKey: randomUUID(),
    lines: [{ sku: 'af-001', quantity: 10 }],
    expectedAmount: 9592000,
  })
  await verify(db, 'dealer', {
    attemptId: bulk.attemptId,
    razorpay_payment_id: 'pay_bulk',
    razorpay_signature: createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update('order_bulk|pay_bulk')
      .digest('hex'),
  })
  global.fetch = original
  await dealer.getByText(bulk.attemptId).waitFor()
  await desk.getByText(bulk.attemptId).waitFor()
  assert.equal(await buyer.getByText(bulk.attemptId).count(), 0)
  console.log('PASS wholesale order sync and isolated histories with fixture payment')
  await desk.screenshot({ path: 'tmp/desk.png' })
  await db.doc('wholesale/af-001').update({ wholesalePaise: 850000 })
  await dealer.reload()
  await dealer.getByText('Wholesale pricing').waitFor()
  await dealer.getByText('₹8,500', { exact: true }).first().waitFor()
  await dealer.getByText('Orders', { exact: true }).click()
  await dealer.getByText(bulk.attemptId).waitFor()
  await dealer.locator('.records strong').filter({ hasText: '₹95,920' }).waitFor()
  await dealer.getByText('Profile', { exact: true }).click()
  await dealer.getByText('Sign out', { exact: true }).click()
  await dealer.getByRole('heading', { name: 'Welcome back' }).waitFor()
  assert.equal(await dealer.locator('.records, .store').count(), 0)
  await login(dealer, 'customer')
  await dealer.getByText('Water essentials').waitFor()
  await dealer.getByText('50 items').waitFor()
  await dealer.getByText('₹11,990', { exact: true }).first().waitFor()
  await dealer.getByText('Orders', { exact: true }).click()
  await dealer.getByText(intent.attemptId).waitFor()
  assert.equal(await dealer.getByText(bulk.attemptId).count(), 0)
  console.log('PASS historical price, sign-out, retail login and history after dealer session')
  // Use the real checkout screen and emulator API. Only the native and provider boundaries are fixtures.
  const phone = await browser.newPage(mobile)
  let opened = 0,
    captures = 0,
    created = 0
  await phone.exposeFunction(
    'testCheckout',
    async (
      plugin: string,
      method: string,
      options: { amount: string; key: string; order_id: string },
    ) => {
      assert.equal(plugin, 'Checkout')
      assert.equal(method, 'open')
      assert.equal(options.amount, '1199000')
      assert.equal(options.key, 'rzp_test_fixture')
      assert.equal(options.order_id, 'order_screen' + created)
      opened++
      if (opened < 3) throw Error(opened === 1 ? 'Cancelled' : 'Declined')
      return {
        response: JSON.stringify({
          razorpay_payment_id: 'pay_screen',
          razorpay_signature: createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
            .update(options.order_id + '|pay_screen')
            .digest('hex'),
        }),
      }
    },
  )
  await phone.addInitScript(() => {
    Object.assign(window, {
      androidBridge: {},
      Capacitor: {
        PluginHeaders: [{ name: 'Checkout', methods: [{ name: 'open', rtype: 'promise' }] }],
        nativePromise: (window as any).testCheckout,
      },
    })
  })
  await phone.route('https://**/*', (route) => route.abort())
  global.fetch = async (input, options) => {
    const url = String(input)
    if (url === 'https://api.razorpay.com/v1/orders') {
      return Response.json({ id: 'order_screen' + ++created, amount: 1199000, currency: 'INR' })
    }
    if (url === 'https://api.razorpay.com/v1/payments/pay_screen') {
      return Response.json({
        order_id: 'order_screen3',
        amount: 1199000,
        currency: 'INR',
        status: ++captures === 1 ? 'authorized' : 'captured',
      })
    }
    if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(url)) throw Error('Unexpected external request')
    return original(input, options)
  }
  try {
    await login(phone, 'customer')
    await phone.getByText('Pearl Wall RO').click()
    await phone.getByText('Continue to cart').click()
    await phone.getByText('Continue to checkout').click()
    await phone.getByLabel('Flat, street, city and PIN code').fill('Sample checkout address')
    await phone.locator('.map').click()
    const pay = phone.getByRole('button', { name: /Pay .*Test mode/ })
    for (let i = 1; i <= 2; i++) {
      await pay.click()
      await phone.getByText(/Your cart is unchanged/).waitFor()
      assert.equal(opened, i)
      assert.equal((await db.collection('orders').get()).size, 2)
    }
    await pay.click()
    await phone.getByText(/Awaiting payment capture/).waitFor()
    assert.equal((await db.collection('orders').get()).size, 2)
    await phone.getByRole('button', { name: 'Retry verification' }).click()
    await phone.getByText('Test payment confirmed').waitFor()
    const id = await phone.locator('main section strong').innerText()
    await desk.getByText(id).waitFor()
    const receipt = (await db.doc('orders/' + id).get()).data()!
    assert.equal(receipt.delivery.text, 'Sample checkout address')
    assert(Number.isFinite(receipt.delivery.lat) && Number.isFinite(receipt.delivery.lng))
    assert.equal(receipt.status, 'paid')
    assert.deepEqual([opened, created, captures], [3, 3, 2])
    assert.equal((await db.collection('orders').get()).size, 3)
    const logs = await db.collection('deliveries').get()
    assert.equal(logs.size, 3)
    assert(logs.docs.every((d) => d.get('state') === 'disabled'))
    console.log(
      'PASS simulated checkout UI, cancellation, decline, capture retry, pin, receipt, sync and disabled alerts',
    )
  } finally {
    global.fetch = original
    await phone.close()
  }
  await db.doc('access/admin').delete()
  await desk.getByText('Administrator access required.').waitFor()
  await apiCheck(
    'status',
    adminToken,
    { id: intent.attemptId, type: 'orders', status: 'shipped' },
    403,
  )
  assert.equal((await db.doc('orders/' + intent.attemptId).get()).get('status'), 'processing')
  await auth.updateUser('admin', { disabled: true })
  await apiCheck('decide', adminToken, forbiddenDecision, 401)
  console.log(
    'PASS admin role removal updates UI and blocks old session, disabled identity rejected',
  )
} catch (error) {
  for (const [i, p] of [buyer, desk, dealer].entries()) {
    console.log(i, (await p.locator('body').innerText()).slice(0, 300))
    await p.screenshot({ path: 'tmp/debug-' + i + '.png' })
  }
  throw error
} finally {
  await browser.close()
  await Promise.all(apps.map((s) => s.close()))
  server.close()
  await db.terminate()
}
