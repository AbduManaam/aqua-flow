// Run via firebase emulators:exec. No real user, payment or message is involved.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080')
process.env.VITE_EMULATORS = 'true'
process.env.VITE_API_URL = 'http://127.0.0.1:5177'
const site = await createServer({
  server: { host: '127.0.0.1', port: 5177, strictPort: true, watch: null },
  cacheDir: 'tmp/vite-registration',
})
let browser
try {
  await site.listen()
  const executablePath =
    process.env.CHROME_PATH ||
    [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      '/usr/bin/chromium',
    ].find(existsSync)
  browser = await chromium.launch({ executablePath, headless: true })
  const page = await browser.newPage({ viewport: { width: 392, height: 842 } })
  await page.route('**/*', (route) =>
    new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
  )
  const bindings = []
  await page.route('**/api/device', (route) => {
    bindings.push(route.request().postDataJSON().token)
    return route.fulfill({ json: { ok: true } })
  })
  await page.addInitScript(() => {
    window.androidBridge = {}
    window.permission = 'denied'
    const callbacks = {}
    window.emitToken = () => callbacks.registration({ value: 'synthetic-registration-token' })
    window.Capacitor = {
      PluginHeaders: [
        {
          name: 'PushNotifications',
          methods: [
            'register',
            'checkPermissions',
            'requestPermissions',
            'addListener',
            'removeListener',
          ].map((name) => ({
            name,
            rtype: name.endsWith('Listener') ? 'callback' : 'promise',
          })),
        },
      ],
      nativeCallback(_plugin, method, options, callback) {
        if (method === 'addListener') callbacks[options.eventName] = callback
        else delete callbacks[options.eventName]
        return options.eventName
      },
      async nativePromise(_plugin, method) {
        if (method === 'register') return window.emitToken()
        return { receive: window.permission }
      },
    }
  })
  await page.goto('http://127.0.0.1:5177/')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const password = randomUUID()
  await button('Create an account').click()
  for (const action of ['Create account', 'Sign in']) {
    await page.getByLabel('Email').fill('signup@example.test')
    await page.getByLabel('Password').fill(password)
    await button(action).click()
    await button('Profile').click()
    if (action === 'Create account') {
      await page.evaluate(() => window.emitToken())
      await button('Enable order notifications').click()
      await page.getByText('Notifications permission denied.').waitFor()
      await page.evaluate(async () => {
        window.permission = 'granted'
        await window.emitToken()
      })
      assert.deepEqual(bindings, [])
      await button('Enable order notifications').click()
      await page.getByText('Device registered for notifications.').waitFor()
      assert.deepEqual(bindings, ['synthetic-registration-token'])
    }
    await button('Sign out').click()
    await button('Sign in').waitFor()
    assert.equal(await button('Create account').count(), 0)
    assert.equal(await page.getByLabel('Password').inputValue(), '')
  }
  assert.deepEqual(bindings, ['synthetic-registration-token', null])
  console.log('PASS unsolicited token ignored, denial, explicit opt-in and sign-out unbinding')
  console.log('PASS registration, sign out, sign in and second sign out without page refresh')
} finally {
  if (browser) await browser.close()
  await site.close()
}
