// Dedicated demo identities only. No order ID is sent, so neither role can mutate an order.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { loadEnv } from 'vite'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  initializeAuth,
  inMemoryPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'

const origin = 'https://aquaflow-c504d-admin.vercel.app'
const projectId = 'aquaflow-c504d'
const expect = (value) => {
  if (!value) throw Error()
}
let phase = 'settings',
  browser,
  app
try {
  const env = loadEnv('production', process.cwd(), 'VITE_FIREBASE_')
  expect(env.VITE_FIREBASE_PROJECT_ID === projectId && !process.env.FIREBASE_AUTH_EMULATOR_HOST)
  const accounts = JSON.parse(
    readFileSync(join(process.env.AQUAFLOW_DEMO_FOLDER, 'accounts.json'), 'utf8'),
  )
  const executablePath =
    process.env.CHROME_PATH ||
    [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      '/usr/bin/chromium',
    ].find(existsSync)
  browser = await chromium.launch({ executablePath, headless: true })
  app = initializeApp({
    projectId,
    apiKey: env.VITE_FIREBASE_API_KEY,
    appId: env.VITE_FIREBASE_APP_ID,
  })
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  for (const role of ['customer', 'dealer', 'admin']) {
    const { email, password, uid } = accounts[role]
    expect(email.startsWith('aquaflow-' + role + '-') && email.endsWith('@example.test'))
    phase = role + ' sign-in'
    const { user } = await signInWithEmailAndPassword(auth, email, password)
    expect(user.uid === uid)
    const headers = {
      authorization: 'Bearer ' + (await user.getIdToken()),
      'content-type': 'application/json',
    }
    phase = role + ' server authorization'
    const response = await fetch(origin + '/api/status', {
      method: 'POST',
      headers,
      body: '{}',
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    })
    const admin = role === 'admin'
    const approved = role === 'dealer' && process.argv.includes('--approved-dealer')
    expect(response.status === (admin ? 400 : 403))
    expect(
      (await response.json()).error ===
        (admin ? 'Invalid record.' : 'Administrator access required.'),
    )
    phase = role + ' Firestore access'
    for (const collection of ['products', 'wholesale']) {
      const url =
        'https://firestore.googleapis.com/v1/projects/' +
        projectId +
        '/databases/(default)/documents/' +
        collection +
        '/af-001'
      const result = await fetch(url, {
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      })
      expect(result.status === (admin || approved || collection === 'products' ? 200 : 403))
      await result.body?.cancel()
    }
    await signOut(auth)
    phase = role + ' hosted UI'
    const page = await browser.newPage()
    page.setDefaultTimeout(30000)
    await page.goto(origin)
    expect(new URL(page.url()).origin === origin)
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    if (admin) {
      await page.getByRole('heading', { name: 'Orders' }).waitFor()
      await page.locator('.records article, .records p.card').first().waitFor()
      expect((await page.getByRole('alert').count()) === 0)
    } else {
      await page.getByText('Administrator access required.').waitFor()
      expect((await page.locator('.desk, .records').count()) === 0)
    }
    await page.getByRole('button', { name: 'Sign out' }).click()
    await page.getByRole('button', { name: 'Sign in' }).waitFor()
    await page.close()
    console.log('PASS', role, 'hosted UI, sign-out, API', response.status, 'and Firestore access')
  }
} catch {
  console.error('Live check stopped at ' + phase)
  process.exitCode = 1
} finally {
  if (browser) await browser.close()
  if (app) await deleteApp(app)
}
