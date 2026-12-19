import { loadEnv } from 'vite'
import { readFileSync, existsSync } from 'node:fs'

const config = loadEnv('production', process.cwd(), '')
const file = 'android/app/google-services.json'
function check(name, ready) {
  console.log(ready ? 'OK' : 'PENDING', name)
  if (!ready) process.exitCode = 1
}
const android = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
const fields = ['PROJECT_ID', 'APP_ID', 'API_KEY', 'AUTH_DOMAIN', 'MESSAGING_SENDER_ID']
for (const key of fields) check('VITE_FIREBASE_' + key, config['VITE_FIREBASE_' + key]?.trim())
check(
  'com.aquaflow.store Android registration',
  android?.client?.some(
    (c) => c.client_info.android_client_info.package_name === 'com.aquaflow.store',
  ),
)
check(
  'Matching Firebase project',
  android && config.VITE_FIREBASE_PROJECT_ID === android.project_info.project_id,
)
check(
  'Matching sender',
  android && config.VITE_FIREBASE_MESSAGING_SENDER_ID === android.project_info.project_number,
)
check(
  'Web app ID for same project',
  android &&
    config.VITE_FIREBASE_APP_ID?.startsWith('1:' + android.project_info.project_number + ':web:'),
)
check('HTTPS API origin', /^https:\/\/[^/]+\/?$/.test(config.VITE_API_URL ?? ''))
let serviceAccount
try {
  const raw =
    config.FIREBASE_ADMIN_JSON ||
    (config.GOOGLE_APPLICATION_CREDENTIALS &&
      readFileSync(config.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))
  if (raw) serviceAccount = JSON.parse(raw)
} catch {
  // Never print JSON, file paths or parsing errors containing credential data.
}
check(
  'Matching Firebase service account (local config only)',
  serviceAccount?.type === 'service_account' &&
    serviceAccount.project_id === config.VITE_FIREBASE_PROJECT_ID &&
    serviceAccount.client_email &&
    serviceAccount.private_key?.includes('PRIVATE KEY'),
)
check(
  'Test payment keys',
  config.RAZORPAY_KEY_ID?.startsWith('rzp_test_') && config.RAZORPAY_KEY_SECRET,
)
check('Demo buyer UID', config.DEMO_BUYER_UID?.trim())
check(
  'Email recipient and EmailJS fields',
  [
    'DEMO_EMAIL',
    'EMAILJS_SERVICE_ID',
    'EMAILJS_TEMPLATE_ID',
    'EMAILJS_PUBLIC_KEY',
    'EMAILJS_PRIVATE_KEY',
  ].every((k) => config[k]?.trim()),
)
check(
  'SMS recipient and TextBee fields',
  ['DEMO_SMS', 'TEXTBEE_DEVICE_ID', 'TEXTBEE_API_KEY'].every((k) => config[k]?.trim()),
)
console.log('Delivery switch', config.ENABLE_DEMO_ALERTS === 'true' ? 'ON' : 'OFF')
