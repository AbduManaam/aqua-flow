import { cpSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const cwd = mkdtempSync(join(tmpdir(), 'aquaflow-check-'))
try {
  cpSync('dist', join(cwd, 'dist'), { recursive: true })
  const run = () =>
    spawnSync(process.execPath, [resolve('scripts/check-build.mjs')], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, RAZORPAY_KEY_SECRET: 'dummy-value-for-build-test' },
    })
  assert.equal(run().status, 0)
  const asset = join(cwd, 'dist/admin/sample.css')
  for (const [fixture, reason] of [
    ['dummy-value-for-build-test', 'Server-only value'],
    [['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' '), 'Private key'],
    ['TEXTBEE_API_KEY', 'Private configuration name'],
  ]) {
    writeFileSync(asset, fixture)
    const result = run()
    assert.equal(result.status, 1)
    assert(result.stderr.includes(reason))
    assert(!result.stderr.includes(fixture))
  }
  console.log('PASS clean output and 3 redacted rejection checks in a temporary copy')
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
