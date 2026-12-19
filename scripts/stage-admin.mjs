// Prepare an isolated Vercel source tree. Never copy the working directory wholesale.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, lstatSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { loadEnv } from 'vite'
import assert from 'node:assert/strict'

const files = [
  '.npmrc',
  '.nvmrc',
  '.vercelignore',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'vite.config.ts',
  'index.html',
  'public/favicon.svg',
  'vercel.json',
  'api/[action].ts',
  'scripts/check-build.mjs',
  'server/alerts.ts',
  'server/db.ts',
  'server/handler.ts',
  'server/payments.ts',
  'src/account.tsx',
  'src/admin.tsx',
  'src/catalog.ts',
  'src/checkout.tsx',
  'src/firebase.ts',
  'src/mobile.tsx',
  'src/records.tsx',
  'src/session.tsx',
  'src/store.ts',
  'src/theme.css',
]
const verifyAdmin = process.argv.includes('--verify-admin')
if (verifyAdmin) files.push('scripts/check-admin.mjs')
const env = loadEnv('production', process.cwd(), '')
const privateValues = Object.entries(env)
  .filter(
    ([key, value]) =>
      /^(FIREBASE_ADMIN_|RAZORPAY_|DEMO_|EMAILJS_|TEXTBEE_|CLOUDFLARE_|CLOUDINARY_|INSTAGRAM_|SOCIAL_|GOOGLE_APPLICATION_CREDENTIALS)/.test(
        key,
      ) && value.length > 6,
  )
  .map(([, value]) => value)
mkdirSync('tmp', { recursive: true })
const stage = mkdtempSync(join('tmp', 'admin-release-'))
for (const file of files) {
  assert(lstatSync(file).isFile(), 'Expected regular file')
  let data = readFileSync(file)
  if (verifyAdmin && file === 'vercel.json') {
    const config = JSON.parse(data.toString())
    config.buildCommand += ' && node scripts/check-admin.mjs --hosted'
    data = Buffer.from(JSON.stringify(config, null, 2))
  }
  assert(!privateValues.some((v) => data.includes(v)), 'Private configuration in release inputs')
  assert(
    !/-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----|_authToken|https?:\/\/[^/\s]+:[^/\s]+@/.test(
      data.toString(),
    ),
    'Credential marker in release inputs',
  )
  const target = join(stage, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, data, { flag: 'wx' })
}
console.log(stage)
