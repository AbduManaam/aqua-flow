// Test the built customer and dealer screens with real Firebase reads only.
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { catalog } from '../src/catalog.ts'
import { money } from '../src/store.ts'

let site,
  browser,
  phase = 'setup'
const expect = (ok) => {
  if (!ok) throw Error()
}
try {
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
  site = await preview({
    mode: 'production',
    preview: { host: '127.0.0.1', port: 4191, strictPort: true },
  })
  browser = await chromium.launch({ executablePath, headless: true })
  for (const role of ['customer', 'dealer']) {
    phase = role + ' login'
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    page.setDefaultTimeout(30000)
    await page.route('https://aquaflow-c504d-admin.vercel.app/**', (route) => route.abort())
    await page.goto('http://127.0.0.1:4191/')
    await page.getByText(role, { exact: true }).click()
    await page.getByLabel('Email').fill(accounts[role].email)
    await page.getByLabel('Password').fill(accounts[role].password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    if (role === 'customer') {
      phase = 'retail cards'
      await page.getByText('50 items').waitFor()
      const cards = await page.locator('.item').evaluateAll((items) =>
        items.map((item) => {
          const style = getComputedStyle(item.querySelector('.photo'))
          return {
            name: item.querySelector('h3').textContent,
            price: item.querySelector('.price strong').textContent,
            image: style.backgroundImage,
            position: style.backgroundPosition,
          }
        }),
      )
      expect(cards.length === 50 && new Set(cards.map((c) => c.name)).size === 50)
      for (const p of catalog) {
        const c = cards.find((card) => card.name === p.name)
        expect(c?.price === money(p.retailPaise))
        expect(c.image.includes('/photos/' + p.category.toLowerCase() + '.png'))
        expect(c.position === (p.photo % 5) * 25 + '% ' + Math.floor(p.photo / 5) * 100 + '%')
      }
      phase = 'photo decoding'
      const sheets = [...new Set(cards.map((c) => c.image))]
      expect(sheets.length === 5)
      await page.evaluate(
        (urls) =>
          Promise.all(
            urls.map((url) => {
              const image = new Image()
              image.src = url.slice(5, -2)
              return image.decode()
            }),
          ),
        sheets,
      )
      phase = 'product and cart'
      await page.getByText('Pearl Wall RO').click()
      await page.getByText('af-001', { exact: true }).waitFor()
      await page.getByText('Continue to cart').click()
      await page.getByLabel('Add one Pearl Wall RO').click()
      await page.getByText('₹23,980', { exact: true }).waitFor()
      await page.getByText('Clear cart').click()
      await page.getByText('Your cart is empty.').waitFor()
      await page.getByText('Profile', { exact: true }).click()
      console.log(
        'PASS live customer, 50 prices and image positions, 5 decoded sheets, detail and cart',
      )
    } else if (process.argv.includes('--approved-dealer')) {
      phase = 'approved dealer storefront'
      await page.getByText('Wholesale pricing').waitFor()
      await page.getByText('50 items').waitFor()
      await page.getByText('Pearl Wall RO').click()
      await page.getByText('Set bulk quantity to 10').click()
      await page.getByText('Continue to cart').click()
      await page.getByText('₹95,920', { exact: true }).waitFor()
      await page.getByText('Clear cart').click()
      await page.getByText('Profile', { exact: true }).click()
      console.log('PASS approved wholesale storefront and bulk cart')
    } else {
      phase = 'dealer gate'
      await page.getByText('Apply as dealer', { exact: true }).waitFor()
      expect((await page.locator('.store').count()) === 0)
      console.log('PASS dealer application gate without submitting')
    }
    await page.getByText('Sign out', { exact: true }).click()
    await page.getByRole('button', { name: 'Sign in' }).waitFor()
    await page.close()
  }
} catch {
  console.error('Store verification stopped at ' + phase)
  process.exitCode = 1
} finally {
  if (browser) await browser.close()
  if (site) await site.close()
}
