import { chromium } from 'playwright-core'
import { preview, loadEnv } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const executablePath =
  process.env.CHROME_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
  ].find(existsSync)
const browser = await chromium.launch({ executablePath, headless: true })
try {
  for (const mode of ['production', 'admin']) {
    const site = await preview({
      mode,
      preview: { host: '127.0.0.1', port: 4190, strictPort: true },
    })
    try {
      const page = await browser.newPage({ viewport: { width: 360, height: 800 } })
      page.setDefaultTimeout(10000)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.route('**/*', (route) =>
        route.request().url().startsWith('http://127.0.0.1:4190/')
          ? route.continue()
          : route.abort(),
      )
      await page.goto('http://127.0.0.1:4190/')
      const env = loadEnv(mode, process.cwd())
      if (env.VITE_FIREBASE_APP_ID) {
        const button = page.getByRole('button', { name: 'Sign in', exact: true })
        await button.waitFor()
        assert(await button.isEnabled())
      }
      if (mode === 'production') {
        await page.getByText('Browse demo catalog').click()
        await page.getByText('50 items').waitFor()
        await page.getByLabel('Search products').fill('Steel Submersible Pump')
        await page.getByText('1 item', { exact: true }).waitFor()
        await page.getByText('Steel Submersible Pump').click()
        await page.getByText('Continue to cart').click()
        await page.getByText('Sign in to place a test order.').waitFor()
        await page.getByText('Clear cart').click()
        await page.getByText('Your cart is empty.').waitFor()
      } else {
        await page.getByText('Operations desk').waitFor()
        assert.equal(await page.getByText('Browse demo catalog').count(), 0)
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360)
      assert.deepEqual(errors, [])
      console.log(mode, 'production smoke passed')
      await page.close()
    } finally {
      await site.close()
    }
  }
} finally {
  await browser.close()
}
