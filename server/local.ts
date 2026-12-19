import { createServer } from 'node:http'
import { loadEnv } from 'vite'
import handle from './handler.ts'
Object.assign(process.env, loadEnv('development', process.cwd(), ''))
export const server = createServer(async (req, res) => {
  try {
    let raw = ''
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 20000) {
        res.writeHead(413).end()
        return
      }
    }
    await handle(Object.assign(req, { body: raw ? JSON.parse(raw) : {} }), res)
  } catch {
    res.writeHead(400).end()
  }
}).listen(8787, '127.0.0.1', () => console.log('API on http://localhost:8787'))
