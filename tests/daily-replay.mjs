import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { daily, selection } from '../automation/pipeline.ts'

// Run only inside a test process. Every fetch in daily() terminates here.
export async function replay(folder, offset = 0) {
  assert([0, 1, 2].includes(offset))
  const date = new Date(Date.parse('2026-12-18T03:30:00Z') + offset * 86400000)
  const { product } = selection(date)
  assert.equal(product.id, 'af-00' + (6 + offset))
  assert.equal(selection(new Date(+date + 86400000)).product.id, 'af-00' + (7 + offset))
  const jpeg = await readFile(new URL('../evidence/midnight-ro-review.jpg', import.meta.url))
  const caption = product.name + ' concept in navy.\n\n#AquaFlow #WaterPurifiers #HomeAppliances'
  const graph = 'https://graph.facebook.com/v27.0/'
  const cloud = 'https://res.cloudinary.com/mock/image/upload/'
  const image = cloud + 'c_pad,w_1080,h_1080,b_white,f_jpg/fixture.jpg'
  const test = {
    INSTAGRAM_ACCOUNT_ID: '123',
    SOCIAL_PUBLISH_ACCOUNT: '123',
    INSTAGRAM_API_VERSION: 'v27.0',
    INSTAGRAM_ACCESS_TOKEN: 'dummy',
    CLOUDFLARE_ACCOUNT_ID: 'mock',
    CLOUDFLARE_AI_TOKEN: 'dummy',
    CLOUDINARY_API_KEY: 'mock',
    CLOUDINARY_API_SECRET: 'dummy',
    CLOUDINARY_CLOUD_NAME: 'mock',
  }
  const saved = Object.fromEntries(Object.keys(test).map((k) => [k, process.env[k]]))
  const realFetch = globalThis.fetch
  const stages = []
  Object.assign(process.env, test)
  globalThis.fetch = async (url, opts) => {
    const body = opts.body
    if (url === graph + 'me/permissions')
      return Response.json({
        data: ['instagram_basic', 'instagram_content_publish'].map((permission) => ({
          permission,
          status: 'granted',
        })),
      })
    if (url === graph + '123?fields=id,media_count') return Response.json({ id: '123' })
    if (url === graph + '123/content_publishing_limit?fields=quota_usage,config')
      return Response.json({ data: [{ quota_usage: 0, config: { quota_total: 100 } }] })
    if (url.startsWith('https://api.cloudflare.com/client/v4/accounts/mock/ai/run/@cf/')) {
      const req = JSON.parse(body)
      assert.equal(opts.method, 'POST')
      if (url.endsWith('/meta/llama-3.1-8b-instruct')) {
        assert(req.messages[0].content.includes(product.name))
        assert.equal(req.max_tokens, 120)
        stages.push('caption and hashtags')
        return Response.json({ success: true, result: { response: caption } })
      }
      assert(url.endsWith('/black-forest-labs/flux-1-schnell'))
      assert(req.prompt.includes(product.name))
      assert.equal(req.steps, 4)
      stages.push('image')
      return Response.json({ success: true, result: { image: jpeg.toString('base64') } })
    }
    if (url === 'https://api.cloudinary.com/v1_1/mock/image/upload') {
      assert.equal(
        body.get('signature'),
        createHash('sha256')
          .update('timestamp=' + body.get('timestamp') + 'dummy')
          .digest('hex'),
      )
      assert.equal(body.get('file'), 'data:image/jpeg;base64,' + jpeg.toString('base64'))
      stages.push('signed upload')
      return Response.json({ secure_url: cloud + 'fixture.jpg' })
    }
    if (url === image) {
      assert.equal(opts.headers, undefined)
      stages.push('anonymous JPEG')
      return new Response(jpeg, { headers: { 'content-type': 'image/jpeg' } })
    }
    if (url === graph + '123/media') {
      assert.equal(opts.method, 'POST')
      assert.equal(body.get('caption'), caption)
      assert.equal(body.get('image_url'), image)
      stages.push('container')
      return Response.json({ id: 'fixture' })
    }
    if (url === graph + 'fixture?fields=status_code') {
      stages.push('poll')
      return Response.json({ status_code: 'FINISHED' })
    }
    if (url === graph + '123/media_publish') {
      assert.equal(opts.method, 'POST')
      assert.equal(body.get('creation_id'), 'fixture')
      stages.push('simulated publish')
      return Response.json({ id: 'fakeMedia' })
    }
    if (url === graph + 'fakeMedia?fields=permalink') {
      stages.push('permalink')
      return Response.json({ permalink: 'https://example.invalid/fixture' })
    }
    throw Error('Unexpected provider request')
  }
  try {
    const first = await daily(date, folder)
    assert.equal(first.sku, product.id)
    assert.equal(first.permalink, 'https://example.invalid/fixture')
    assert.equal(first.state, 'published')
    assert.deepEqual(await daily(date, folder), first)
    assert.deepEqual(stages, [
      'caption and hashtags',
      'image',
      'signed upload',
      'anonymous JPEG',
      'container',
      'poll',
      'simulated publish',
      'permalink',
    ])
    const result = {
      preview: true,
      sku: first.sku,
      day: first.day,
      stages,
      duplicateSuppressed: true,
    }
    console.log(JSON.stringify(result))
    return result
  } finally {
    globalThis.fetch = realFetch
    for (const [key, value] of Object.entries(saved))
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
  }
}
