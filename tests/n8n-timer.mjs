import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as sleep } from 'node:timers/promises'
import { resolve } from 'node:path'

// Called only by the network-isolated test harness with a new, temporary profile.
export async function runTimer({ run, cli, cwd, env, id }) {
  const db = new DatabaseSync(resolve(cwd, '.n8n/database.sqlite'), { readOnly: true })
  const enabled = () =>
    Boolean(
      db.prepare('SELECT activeVersionId FROM workflow_entity WHERE id=?').get(id)?.activeVersionId,
    )
  const records = () =>
    db
      .prepare(
        'SELECT id,mode,status,startedAt,stoppedAt FROM execution_entity WHERE workflowId=? ORDER BY id',
      )
      .all(id)
  let child
  try {
    assert.equal(enabled(), false)
    await run('publish:workflow', '--id=' + id)
    assert(enabled())
    child = spawn(process.execPath, [cli, 'start'], { env, cwd, stdio: 'ignore' })
    const deadline = Date.now() + 180000
    while (Date.now() < deadline) {
      assert.equal(child.exitCode, null)
      const rows = records()
      if (rows.length >= 2 && rows.every((row) => row.stoppedAt)) break
      await sleep(500)
    }
    const rows = records()
    console.log('Test timer executions', JSON.stringify(rows))
    assert.equal(rows.length, 2)
    assert(rows.every((row) => row.mode === 'trigger' && row.status === 'success'))
  } finally {
    if (child?.exitCode === null) {
      child.kill('SIGTERM')
      for (let i = 0; i < 30 && child.exitCode === null && !child.signalCode; i++) await sleep(500)
      if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL')
    }
    if (enabled()) await run('unpublish:workflow', '--id=' + id)
    assert.equal(enabled(), false)
    console.log('Temporary timer disabled')
    db.close()
  }
}
