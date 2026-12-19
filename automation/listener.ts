import { createServer } from 'node:http'

export function createListener(token: string, run: () => Promise<unknown>) {
  if (token.length < 32)
    throw Error('Use a dedicated random trigger secret of at least 32 characters.')
  return createServer(async (req, res) => {
    if (
      req.method !== 'POST' ||
      req.url !== '/daily' ||
      req.headers.authorization !== 'Bearer ' + token
    ) {
      res.writeHead(403).end()
      return
    }
    try {
      const result = await run()
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result))
    } catch {
      res.writeHead(503).end('Daily post failed. Inspect settings and local run state.')
    }
  })
}
