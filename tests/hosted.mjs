// Public smoke checks only. No accounts, secrets or record identifiers are supplied.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.argv[2]
assert(/^https:\/\/aquaflow-c504d-admin(?:-[a-z0-9-]+)?\.vercel\.app$/.test(origin))
const executablePath =
  process.env.CHROME_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
  ].find(existsSync)
const browser = await chromium.launch({ executablePath, headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', () => errors.push('browser error'))
  const home = await page.goto(origin)
  assert.equal(home.status(), 200)
  assert.equal(new URL(page.url()).origin, origin)
  for (const [key, value] of Object.entries({
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  }))
    assert.equal(home.headers()[key], value)
  await page.getByRole('heading', { name: 'Operations desk' }).waitFor()
  assert(await page.getByRole('button', { name: 'Sign in' }).isEnabled())
  assert.equal(await page.locator('.desk, .records, .preview').count(), 0)
  assert.equal(errors.length, 0)
  console.log('PASS hosted login, signed-out boundaries and response headers')
  for (const [method, expected] of [
    ['GET', 405],
    ['POST', 401],
    ['OPTIONS', 204],
  ]) {
    const response = await page.request.fetch(origin + '/api/status', {
      method,
      headers: { origin: 'https://localhost' },
      ...(method === 'POST' ? { data: {} } : {}),
      maxRedirects: 0,
    })
    console.log(method, response.status())
    assert.equal(response.status(), expected)
    assert.match(response.headers()['cache-control'] || '', /no-store/)
    assert.equal(response.headers()['access-control-allow-origin'], 'https://localhost')
    if (method === 'POST') assert.deepEqual(await response.json(), { error: 'Please sign in.' })
  }
} finally {
  await browser.close()
}
