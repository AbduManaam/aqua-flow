import { it, expect, vi, afterEach } from 'vitest'
import {
  checkInstagram,
  daily,
  generateCaption,
  generateImage,
  selection,
  upload,
} from '../automation/pipeline'
import { createHash } from 'node:crypto'
import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createListener } from '../automation/listener'
const date = new Date('2026-12-18T18:29:59Z')
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
it('accepts only an authenticated daily POST and hides worker errors', async () => {
  const token = 'mock'.repeat(10)
  const run = vi
    .fn()
    .mockResolvedValueOnce({ preview: true })
    .mockRejectedValueOnce(Error('private provider error'))
  const server = createListener(token, run)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('Expected local port')
    const base = 'http://127.0.0.1:' + address.port
    const headers = { Authorization: 'Bearer ' + token }
    const post = { method: 'POST', headers }
    expect((await fetch(base + '/daily', { headers })).status).toBe(403)
    expect((await fetch(base + '/daily', { method: 'POST' })).status).toBe(403)
    expect((await fetch(base + '/other', post)).status).toBe(403)
    expect(run).not.toHaveBeenCalled()
    expect(await (await fetch(base + '/daily', post)).json()).toEqual({ preview: true })
    const fail = await fetch(base + '/daily', post)
    expect(fail.status).toBe(503)
    expect(await fail.text()).not.toContain('private provider error')
    expect(run).toHaveBeenCalledTimes(2)
  } finally {
    server.close()
  }
})
it('changes SKU at Indian midnight', () => {
  const now = selection(date),
    next = selection(new Date(+date + 1000))
  expect(now.day).toBe('2026-12-18')
  expect(next.day).toBe('2026-12-19')
  expect(next.product.id).not.toBe(now.product.id)
})
it('refuses to publish by default', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  vi.stubEnv('INSTAGRAM_ACCOUNT_ID', '123')
  vi.stubEnv('SOCIAL_PUBLISH_ACCOUNT', '')
  await expect(daily()).rejects.toThrow('Publishing is disabled')
  expect(fetch).not.toHaveBeenCalled()
})
const graph = 'https://graph.facebook.com/v27.0/'
function metaSettings() {
  vi.stubEnv('INSTAGRAM_ACCOUNT_ID', '123')
  vi.stubEnv('INSTAGRAM_ACCESS_TOKEN', 'mock-token')
  vi.stubEnv('INSTAGRAM_API_VERSION', 'v27.0')
}
function graphRead(url: string, failure = '') {
  if (url === graph + 'me/permissions')
    return Response.json({
      data: [
        { permission: 'instagram_basic', status: 'granted' },
        {
          permission: 'instagram_content_publish',
          status: failure === 'grant' ? 'declined' : 'granted',
        },
      ],
    })
  if (url === graph + '123?fields=id,media_count')
    return Response.json({ id: failure === 'account' ? '456' : '123' })
  if (url === graph + '123/content_publishing_limit?fields=quota_usage,config')
    return Response.json({
      data: [{ quota_usage: failure === 'quota' ? 100 : 0, config: { quota_total: 100 } }],
    })
  throw Error('Unexpected request')
}
it('checks only the verified Graph host via authenticated GET', async () => {
  metaSettings()
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    expect(init).toMatchObject({
      method: 'GET',
      redirect: 'error',
      headers: { Authorization: 'Bearer mock-token' },
    })
    return graphRead(url)
  })
  vi.stubGlobal('fetch', fetch)
  expect(await checkInstagram()).toEqual({ used: 0, total: 100 })
  expect(fetch).toHaveBeenCalledTimes(3)
})
it.each(['grant', 'account', 'quota', 'version'])(
  'stops before reserving the day on invalid %s',
  async (failure) => {
    metaSettings()
    vi.stubEnv('SOCIAL_PUBLISH_ACCOUNT', '123')
    if (failure === 'version') vi.stubEnv('INSTAGRAM_API_VERSION', 'v24.0')
    const folder = await mkdtemp(join(tmpdir(), 'aqua-test-'))
    const fetch = vi.fn(async (url: string) => graphRead(url, failure))
    vi.stubGlobal('fetch', fetch)
    await expect(daily(date, folder)).rejects.toThrow(new RegExp(failure, 'i'))
    expect(await readdir(folder)).toEqual([])
    expect(fetch).toHaveBeenCalledTimes({ grant: 1, account: 2, quota: 3, version: 0 }[failure]!)
  },
)
const jpeg = Buffer.concat([Buffer.from([255, 216]), Buffer.alloc(128), Buffer.from([255, 217])])
function imageSettings() {
  for (const key of [
    'CLOUDINARY_API_SECRET',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDFLARE_ACCOUNT_ID',
    'CLOUDFLARE_AI_TOKEN',
  ])
    vi.stubEnv(key, '123')
}
const source = 'https://res.cloudinary.com/123/image/upload/product.jpg'
it('caps caption output, strips provider notes and keeps three hashtags', async () => {
  imageSettings()
  const { product } = selection(date)
  const draft = 'Midnight RO concept in navy. #AquaFlow #MidnightRO #Design'
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    expect(url).toContain('meta/llama-3.1-8b-instruct')
    const body = JSON.parse(String(init.body))
    expect(body.max_tokens).toBe(120)
    expect(body.messages[0].content).toContain(product.name)
    return Response.json({ success: true, result: { response: draft + '\nNote: explanation' } })
  })
  expect(await generateCaption(product)).toBe(draft.replace(' #AquaFlow', '\n\n#AquaFlow'))
})
it.each([
  'Midnight RO concept #AquaFlow #Design #design',
  'Midnight RO concept #AquaFlow #Design',
  'Other product concept #AquaFlow #Design #MidnightRO',
  'Midnight RO concept https://example.com #AquaFlow #Design #MidnightRO',
  'Midnight RO #AquaFlow #Design #MidnightRO',
])('rejects unsafe or malformed caption %s', async (response) => {
  imageSettings()
  vi.stubGlobal('fetch', async () => Response.json({ success: true, result: { response } }))
  await expect(generateCaption(selection(date).product)).rejects.toThrow('Caption needs review')
})
it('generates the selected SKU, signs upload and retrieves a JPEG without credentials', async () => {
  imageSettings()
  const { product } = selection(date)
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    if (
      url ===
      'https://api.cloudflare.com/client/v4/accounts/123/ai/run/@cf/black-forest-labs/flux-1-schnell'
    ) {
      expect(init.method).toBe('POST')
      const prompt = JSON.parse(String(init.body)).prompt
      expect(JSON.parse(String(init.body)).steps).toBe(4)
      expect(prompt).toContain('Only one chrome tap')
      expect(prompt).toContain(product.name)
      expect(prompt).toContain('wall-mounted reverse osmosis water purifier')
      expect(prompt).toContain('midnight navy')
      expect(init.headers).toMatchObject({ Authorization: 'Bearer 123' })
      return Response.json({ success: true, result: { image: jpeg.toString('base64') } })
    }
    if (url === 'https://api.cloudinary.com/v1_1/123/image/upload') {
      const form = init.body as FormData
      expect(init.method).toBe('POST')
      expect(form.get('api_key')).toBe('123')
      expect(form.get('file')).toBe('data:image/jpeg;base64,' + jpeg.toString('base64'))
      expect(form.get('signature')).toBe(
        createHash('sha256')
          .update('timestamp=' + form.get('timestamp') + '123')
          .digest('hex'),
      )
      return Response.json({ secure_url: source })
    }
    expect(url).toBe(
      'https://res.cloudinary.com/123/image/upload/c_pad,w_1080,h_1080,b_white,f_jpg/product.jpg',
    )
    expect(init.method).toBe('GET')
    expect(init.headers).toBeUndefined()
    return new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg' } })
  })
  vi.stubGlobal('fetch', fetch)
  expect((await upload(await generateImage(product))).jpeg).toEqual(jpeg)
  expect(fetch).toHaveBeenCalledTimes(3)
})
it('reports a missing create grant without echoing Cloudinary identifiers', async () => {
  imageSettings()
  const message =
    '[prodenv:private] Request forbidden due to missing permissions (actions=["create"])'
  const fetch = vi.fn().mockResolvedValue(Response.json({ error: { message } }, { status: 403 }))
  vi.stubGlobal('fetch', fetch)
  await expect(upload(jpeg)).rejects.toThrow(
    /^Cloudinary HTTP 403: missing asset create permission$/,
  )
  expect(fetch).toHaveBeenCalledTimes(1)
})
it('rejects an invalid cached preview before uploading', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  await expect(upload(Buffer.from('bad'))).rejects.toThrow('Expected a JPEG for upload')
  expect(fetch).not.toHaveBeenCalled()
})
it('rejects a fake public JPEG even if its MIME type looks valid', async () => {
  imageSettings()
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ secure_url: source }))
      .mockResolvedValueOnce(
        new Response('invalid', { headers: { 'Content-Type': 'image/jpeg' } }),
      ),
  )
  await expect(upload(jpeg)).rejects.toThrow('Invalid public JPEG')
})
it.each([false, true])('prevents duplicate publication, timeout=%s', async (timeout) => {
  const folder = await mkdtemp(join(tmpdir(), 'aqua-test-'))
  imageSettings()
  vi.stubEnv('SOCIAL_PUBLISH_ACCOUNT', '123')
  metaSettings()
  let posted = 0
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.includes('llama'))
      return Response.json({
        success: true,
        result: {
          response: selection(date).product.name + ' concept #AquaFlow #MidnightRO #Design',
        },
      })
    if (url.includes('flux'))
      return Response.json({ success: true, result: { image: jpeg.toString('base64') } })
    if (url.includes('api.cloudinary')) return Response.json({ secure_url: source })
    if (url.includes('res.cloudinary'))
      return new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg' } })
    expect(url.startsWith(graph)).toBe(true)
    if (url === graph + '123/media_publish') {
      expect(init.method).toBe('POST')
      expect(String(init.body)).toBe('creation_id=container')
      posted++
      if (timeout) throw Error('timeout')
      return Response.json({ id: 'published' })
    }
    if (url === graph + 'container?fields=status_code')
      return Response.json({ status_code: 'FINISHED' })
    if (url === graph + 'published?fields=permalink') return Response.json({ permalink: 'test' })
    if (url === graph + '123/media') {
      expect(init.method).toBe('POST')
      return Response.json({ id: 'container' })
    }
    return graphRead(url)
  })
  for (let i = 0; i < 2; i++) {
    if (timeout) await expect(daily(date, folder)).rejects.toThrow()
    else expect((await daily(date, folder)).state).toBe('published')
  }
  expect(posted).toBe(1)
})
