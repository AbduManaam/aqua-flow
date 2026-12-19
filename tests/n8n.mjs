import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, realpath, writeFile, unlink } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'
import { createListener } from '../automation/listener.ts'
import { replay } from './daily-replay.mjs'

const flow = JSON.parse(await readFile('automation/n8n.json', 'utf8'))
const [clock, post] = flow.nodes
assert.equal(flow.active, false)
assert.equal(flow.nodes.length, 2)
assert.equal(flow.settings.timezone, 'Asia/Kolkata')
assert.equal(clock.type, 'n8n-nodes-base.scheduleTrigger')
assert.deepEqual(clock.parameters.rule.interval, [
  { field: 'days', daysInterval: 1, triggerAtHour: 9, triggerAtMinute: 0 },
])
assert.equal(flow.connections[clock.name].main[0][0].node, post.name)
assert.equal(post.type, 'n8n-nodes-base.httpRequest')
assert.equal(post.parameters.method, 'POST')
assert.equal(post.parameters.url, 'http://127.0.0.1:8788/daily')
assert.equal(post.parameters.genericAuthType, 'httpHeaderAuth')
assert.equal(post.retryOnFail, false)
assert.equal(post.credentials, undefined)

await mkdir('tmp', { recursive: true })
const cwd = await mkdtemp(resolve('tmp', 'n8n-check-'))
const cli = await realpath(process.argv[2] || 'tmp/n8n-local/node_modules/n8n/bin/n8n')
const require = createRequire(cli)
const base = dirname(require.resolve('n8n-nodes-base/package.json'))
const { toCronExpression } = require(resolve(base, 'dist/nodes/Schedule/GenericFunctions.js'))
const timed = process.argv.includes('--timed')
flow.id = 'aquaDryRunFlow01'
const cron = toCronExpression(clock.parameters.rule.interval[0], flow.id + ':' + clock.id)
assert.match(cron, /^\d{1,2} 0 9 \* \* \*$/)
console.log('n8n schedule expression verified for', flow.settings.timezone)
const token = randomBytes(32).toString('hex')
const env = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([key]) =>
      /^(PATH|SystemRoot|ComSpec|PATHEXT|TEMP|TMP|USERPROFILE|HOME|APPDATA|LOCALAPPDATA)$/i.test(
        key,
      ),
    ),
  ),
  N8N_USER_FOLDER: cwd,
  N8N_DIAGNOSTICS_ENABLED: 'false',
  N8N_VERSION_NOTIFICATIONS_ENABLED: 'false',
  N8N_TEMPLATES_ENABLED: 'false',
  N8N_PERSONALIZATION_ENABLED: 'false',
  N8N_ENCRYPTION_KEY: randomBytes(32).toString('hex'),
  N8N_LISTEN_ADDRESS: '127.0.0.1',
  GENERIC_TIMEZONE: flow.settings.timezone,
}
const credential = { id: 'aquaMockHeader01', name: 'Temporary test header' }
post.credentials = { httpHeaderAuth: credential }
if (timed) {
  const { networkInterfaces } = await import('node:os')
  assert.equal(process.cwd(), '/tmp')
  assert(
    Object.values(networkInterfaces())
      .flat()
      .every((nic) => nic.internal),
  )
  const { CronTime } = createRequire(resolve(base, 'package.json'))('cron')
  const schedule = new CronTime(cron, flow.settings.timezone)
  let cursor = new Date('2026-12-19T00:00:00Z')
  for (let i = 0; i < 3; i++) {
    const next = schedule.getNextDateFrom(cursor, flow.settings.timezone)
    assert.equal(next.toFormat('yyyy-MM-dd HH:mm'), '2026-12-' + (19 + i) + ' 09:00')
    assert.equal(next.toUTC().toFormat('HH:mm'), '03:30')
    console.log('Daily occurrence', next.toISO())
    cursor = next.toJSDate()
  }
  // Modify only the isolated test copy. Keep the real Schedule Trigger, not a manual node.
  clock.parameters.rule.interval = [{ field: 'seconds', secondsInterval: 20 }]
} else {
  flow.nodes.push({
    id: 'manual',
    name: 'Test only',
    position: [0, 200],
    parameters: {},
    type: 'n8n-nodes-base.manualTrigger',
    typeVersion: 1,
  })
  flow.connections['Test only'] = structuredClone(flow.connections[clock.name])
}
let calls = 0
const receiver = createListener(token, async () => {
  assert(++calls <= (timed ? 2 : 1))
  return replay(cwd, timed ? calls : 0)
})
receiver.listen(8788, '127.0.0.1')
await once(receiver, 'listening')
const credFile = resolve(cwd, 'header.json')
async function run(...args) {
  try {
    const { stdout } = await promisify(execFile)(process.execPath, [cli, ...args], {
      cwd,
      env,
      timeout: 180000,
      windowsHide: true,
      maxBuffer: 4_000_000,
    })
    console.log(args[0], 'completed')
    return stdout
  } catch (e) {
    throw Error((e.stdout + ' ' + e.stderr).replaceAll(token, '[redacted]').slice(-1500))
  }
}
try {
  const denied = await fetch(post.parameters.url, { method: 'POST' })
  assert.equal(denied.status, 403)
  assert.equal(calls, 0)
  console.log('Inactive 09:00 IST workflow checked. Anonymous trigger denied.')
  await writeFile(
    credFile,
    JSON.stringify([
      {
        ...credential,
        type: 'httpHeaderAuth',
        data: { name: 'Authorization', value: 'Bearer ' + token },
      },
    ]),
  )
  await writeFile(resolve(cwd, 'workflow.json'), JSON.stringify([flow]))
  await run('import:credentials', '--input=header.json')
  await unlink(credFile)
  await run('import:workflow', '--input=workflow.json')
  if (timed) {
    const { runTimer } = await import('./n8n-timer.mjs')
    await runTimer({ run, cli, cwd, env, id: flow.id })
    assert.equal(calls, 2)
  } else {
    const output = await run('execute', '--id=' + flow.id)
    assert.equal(calls, 1)
    assert.match(output, /"preview":\s*true/)
    console.log('One authenticated CLI call. No provider calls or schedule activation.')
  }
} finally {
  receiver.close()
  await unlink(credFile).catch(() => {})
}
