import { loadEnv } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const env = loadEnv('production', process.cwd(), '')
const privateKeys = [
  'RAZORPAY_KEY_SECRET',
  'FIREBASE_ADMIN_JSON',
  'GOOGLE_APPLICATION_CREDENTIALS',
  'DEMO_BUYER_UID',
  'DEMO_EMAIL',
  'DEMO_SMS',
  'EMAILJS_SERVICE_ID',
  'EMAILJS_TEMPLATE_ID',
  'TEXTBEE_DEVICE_ID',
  'EMAILJS_PRIVATE_KEY',
  'TEXTBEE_API_KEY',
  'CLOUDFLARE_AI_TOKEN',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'INSTAGRAM_ACCESS_TOKEN',
  'SOCIAL_TRIGGER_SECRET',
]
const secrets = privateKeys.map((key) => env[key]).filter((value) => value?.length > 6)
if (env.FIREBASE_ADMIN_JSON || env.GOOGLE_APPLICATION_CREDENTIALS) {
  try {
    const account = JSON.parse(
      env.FIREBASE_ADMIN_JSON || readFileSync(env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'),
    )
    if (account.private_key)
      secrets.push(...account.private_key.split(/\r?\n/).filter((s) => s.length > 35))
    if (account.client_email) secrets.push(account.client_email)
  } catch {
    throw Error('Cannot check configured server credentials. Check the JSON or file setting.')
  }
}
for (const build of ['mobile', 'admin']) {
  const path = join('dist', build)
  let bundle = ''
  for (const file of readdirSync(path, { recursive: true, withFileTypes: true })) {
    assert(!file.isSymbolicLink(), 'Unexpected link in ' + build)
    if (!file.isFile()) continue
    assert(
      !/^(\.env|google-services\.json)|\.(pem|key|p12|jks|map)$/i.test(file.name),
      'Unsafe file in ' + build,
    )
    const data = readFileSync(join(file.parentPath, file.name))
    assert(
      !/-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----/.test(data.toString('latin1')),
      'Private key in ' + build,
    )
    for (const name of privateKeys)
      assert(!data.includes(name), 'Private configuration name in ' + build)
    for (const secret of secrets) assert(!data.includes(secret), 'Server-only value in ' + build)
    if (file.name.endsWith('.js')) bundle += data.toString() + '\n'
  }
  assert(bundle.includes('No applications yet.') === (build === 'admin'), 'Wrong admin entry')
  assert(bundle.includes('Water essentials') === (build === 'mobile'), 'Wrong mobile entry')
  if (env.VITE_FIREBASE_APP_ID)
    assert(bundle.includes(env.VITE_FIREBASE_APP_ID), 'Expected web app ID missing')
  console.log(build, 'entry and configured secret exclusions passed')
}
