import { createHash } from 'node:crypto'
import { setTimeout as pause } from 'node:timers/promises'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { catalog } from '../src/catalog.ts'
import { requireValue } from '../src/store.ts'

export function selection(date: Date) {
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(date)
  return { day, product: catalog[Math.floor(Date.parse(day) / 86400000) % catalog.length] }
}
export function setting(key: string) {
  const value = process.env[key]?.trim()
  requireValue(value, 'Missing ' + key)
  return value
}
async function request(url: string, init: RequestInit) {
  const response = await fetch(url, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) {
    const host = new URL(url).hostname
    if (host === 'api.cloudinary.com' && response.status === 403) {
      const error = await response.json().catch(() => null)
      if (error?.error?.message?.includes('missing permissions (actions=["create"])'))
        throw Error('Cloudinary HTTP 403: missing asset create permission')
    }
    throw Error(host + ' HTTP ' + response.status)
  }
  return response.json()
}
async function ai(model: string, prompt: string) {
  const data = await request(
    'https://api.cloudflare.com/client/v4/accounts/' +
      setting('CLOUDFLARE_ACCOUNT_ID') +
      '/ai/run/@cf/' +
      model,
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + setting('CLOUDFLARE_AI_TOKEN'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        model.startsWith('meta/')
          ? { messages: [{ role: 'user', content: prompt }], max_tokens: 120, temperature: 0.3 }
          : { prompt, steps: 4 },
      ),
    },
  )
  requireValue(data.success && data.result, 'Generation failed')
  return data.result
}
function isJpeg(bytes: Buffer) {
  return (
    bytes.length > 100 &&
    bytes.readUInt16BE(0) === 0xffd8 &&
    bytes.readUInt16BE(bytes.length - 2) === 0xffd9
  )
}
function appearance(product: (typeof catalog)[number]) {
  return product.id === 'af-006'
    ? 'A wall-mounted reverse osmosis water purifier with a glossy midnight navy rounded rectangular cabinet, vertical cyan indicator and curved silver trim. Only one chrome tap centered on the lower front panel. Flat sealed bottom.'
    : 'For a water purifier shop.'
}
export async function generateCaption(product: (typeof catalog)[number]) {
  const { response } = await ai(
    'meta/llama-3.1-8b-instruct',
    `Write a two-line Instagram post for ${product.name} (${product.category}). Facts: ${appearance(product)} First line: one brief sentence using the exact words "${product.name} concept" and two specific visual details. Second line: #AquaFlow followed by two different product hashtags. Stop immediately after the third hashtag. No notes, quotation marks, health claims, prices, links or promises.`,
  )
  const caption =
    typeof response === 'string'
      ? response
          .split(/\n\s*(?:---\s*\n|Note:)/i, 1)[0]
          .trim()
          .replace(/\s+#AquaFlow\b/i, '\n\n#AquaFlow')
      : ''
  const tags = caption.match(/#[a-zA-Z0-9_]+/g) ?? []
  requireValue(
    caption.includes(product.name) &&
      /\bconcept\b/i.test(caption) &&
      caption.length < 2200 &&
      !/https?:|www\.|[₹$]/i.test(caption) &&
      tags.length === 3 &&
      new Set(tags.map((tag) => tag.toLowerCase())).size === 3 &&
      /\s#AquaFlow\s+#\w+\s+#\w+$/i.test(caption),
    'Caption needs review',
  )
  return caption
}
export async function generateImage(product: (typeof catalog)[number]) {
  const { image } = await ai(
    'black-forest-labs/flux-1-schnell',
    `Photorealistic product photo of one ${product.name} (${product.category}). ${appearance(product)} Aqua background, soft daylight, no text or logos, centered square composition.`,
  )
  requireValue(typeof image === 'string', 'No image')
  const bytes = Buffer.from(image, 'base64')
  requireValue(isJpeg(bytes), 'Expected a JPEG from Workers AI')
  return bytes
}
export async function upload(image: Buffer) {
  requireValue(isJpeg(image), 'Expected a JPEG for upload')
  const timestamp = String(Math.floor(Date.now() / 1000))
  const form = new FormData()
  const signature = createHash('sha256')
    .update('timestamp=' + timestamp + setting('CLOUDINARY_API_SECRET'))
    .digest('hex')
  form.set('timestamp', timestamp)
  form.set('api_key', setting('CLOUDINARY_API_KEY'))
  form.set('signature', signature)
  form.set('file', 'data:image/jpeg;base64,' + image.toString('base64'))
  const data = await request(
    'https://api.cloudinary.com/v1_1/' + setting('CLOUDINARY_CLOUD_NAME') + '/image/upload',
    { method: 'POST', body: form },
  )
  requireValue(
    typeof data.secure_url === 'string' &&
      data.secure_url.startsWith(
        'https://res.cloudinary.com/' + setting('CLOUDINARY_CLOUD_NAME') + '/image/upload/',
      ),
    'Unexpected media host',
  )
  const url = data.secure_url.replace('/upload/', '/upload/c_pad,w_1080,h_1080,b_white,f_jpg/')
  const check = await fetch(url, {
    method: 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  })
  requireValue(
    check.ok && check.headers.get('content-type')?.startsWith('image/jpeg'),
    'Image not publicly available as JPEG',
  )
  const jpeg = Buffer.from(await check.arrayBuffer())
  requireValue(isJpeg(jpeg), 'Invalid public JPEG data')
  return { url, jpeg }
}
async function meta(path: string, params?: Record<string, string>) {
  const version = setting('INSTAGRAM_API_VERSION')
  requireValue(version === 'v27.0', 'Expected INSTAGRAM_API_VERSION=v27.0')
  return request('https://graph.facebook.com/' + version + '/' + path, {
    method: params ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + setting('INSTAGRAM_ACCESS_TOKEN') },
    body: params ? new URLSearchParams(params) : undefined,
  })
}
export async function checkInstagram() {
  const account = setting('INSTAGRAM_ACCOUNT_ID')
  requireValue(/^\d+$/.test(account), 'Invalid Instagram account ID')
  const permissions = await meta('me/permissions')
  for (const scope of ['instagram_basic', 'instagram_content_publish']) {
    requireValue(
      permissions.data?.some(
        (grant: { permission: string; status: string }) =>
          grant.permission === scope && grant.status === 'granted',
      ),
      'Missing grant ' + scope,
    )
  }
  const profile = await meta(account + '?fields=id,media_count')
  requireValue(profile.id === account, 'Instagram account mismatch')
  const limits = await meta(account + '/content_publishing_limit?fields=quota_usage,config')
  const used = limits.data?.[0]?.quota_usage
  const total = limits.data?.[0]?.config?.quota_total
  requireValue(
    Number.isInteger(used) && used >= 0 && Number.isInteger(total) && total > 0,
    'Invalid Instagram quota response',
  )
  requireValue(used < total, 'Instagram publishing quota exhausted')
  return { used, total }
}
export async function daily(date = new Date(), folder = '.social-runs') {
  const { day, product } = selection(date)
  const account = setting('INSTAGRAM_ACCOUNT_ID')
  requireValue(
    process.env.SOCIAL_PUBLISH_ACCOUNT === account && /^\d+$/.test(account),
    'Publishing is disabled',
  )
  await checkInstagram()
  await mkdir(folder, { recursive: true })
  const path = folder + '/' + day + '.json'
  const run = {
    day,
    sku: product.id,
    started: date.toISOString(),
    state: 'started',
    container: '',
    media: '',
    permalink: '',
    imageUrl: '',
  }
  try {
    await writeFile(path, JSON.stringify(run), { flag: 'wx' })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
    const prior = JSON.parse(await readFile(path, 'utf8'))
    requireValue(prior.state === 'published', 'Unresolved daily attempt. Reconcile before retry.')
    return prior
  }
  const save = async (state: string) => {
    run.state = state
    await writeFile(path, JSON.stringify(run, null, 2))
  }
  const caption = await generateCaption(product)
  run.imageUrl = (await upload(await generateImage(product))).url
  run.container = (await meta(account + '/media', { caption, image_url: run.imageUrl })).id
  requireValue(run.container, 'Missing container')
  await save('processing')
  for (let poll = 0; poll < 12; poll++) {
    const status = (await meta(run.container + '?fields=status_code')).status_code
    if (status === 'FINISHED') {
      await save('publishing')
      run.media = (await meta(account + '/media_publish', { creation_id: run.container })).id
      requireValue(run.media, 'Publication outcome unknown')
      await save('media-created')
      run.permalink = (await meta(run.media + '?fields=permalink')).permalink
      requireValue(run.permalink, 'Missing permalink')
      await save('published')
      return run
    }
    requireValue(status === 'IN_PROGRESS', 'Unexpected media status')
    await pause(5000)
  }
  throw Error('Media processing timed out')
}
