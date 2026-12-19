// Operator-only adapter for the Firebase CLI version in package-lock.json.
// Authentication stays in the CLI. No service-account file is needed for this one-time seed.
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { loadEnv } from 'vite'
import { catalogDocuments } from './seed-catalog.ts'

const require = createRequire(import.meta.url)
const { Command } = require('firebase-tools/lib/command')
const { requireAuth } = require('firebase-tools/lib/requireAuth')
const { Client } = require('firebase-tools/lib/apiv2')
const rules = require('firebase-tools/lib/gcp/rules')
const db = require('firebase-tools/lib/gcp/firestore')
const {
  convertInputToValue,
  firestoreDocumentToJson,
} = require('firebase-tools/lib/mcp/tools/firestore/converter')
const [operation, project] = process.argv.slice(2)
const env = loadEnv('production', process.cwd(), 'VITE_FIREBASE_')
const android = JSON.parse(readFileSync('android/app/google-services.json', 'utf8')).project_info
if (
  !['inspect', 'seed', 'verify'].includes(operation) ||
  !project ||
  project !== env.VITE_FIREBASE_PROJECT_ID ||
  project !== android.project_id ||
  !env.VITE_FIREBASE_APP_ID?.startsWith('1:' + android.project_number + ':web:')
) {
  throw Error('Specify inspect, seed or verify and the matching Firebase project ID.')
}
const normalize = (s) => s.replaceAll('\r', '').trim()
const expected = catalogDocuments()

async function execute(options) {
  if (options.projectId !== project) throw Error('Project mismatch')
  const release = (await rules.listAllReleases(project)).find((r) =>
    r.name.endsWith('/releases/cloud.firestore'),
  )
  const files = release ? await rules.getRulesetContent(release.rulesetName) : []
  const matches =
    files.length === 1 &&
    normalize(files[0].content) === normalize(readFileSync('firestore.rules', 'utf8'))
  const collections = await db.listCollectionIds(project)
  console.log('Default database collections:', collections.length, 'Rules match:', matches)
  if (operation === 'inspect') {
    if (files.length) {
      mkdirSync('tmp', { recursive: true })
      const backup = 'tmp/firestore-before-' + Date.now() + '.json'
      writeFileSync(backup, JSON.stringify({ project, release, files }, null, 2), { flag: 'wx' })
      console.log('Rules snapshot:', backup)
    }
    console.log(
      'Catalog collections already present:',
      collections.filter((name) => ['products', 'wholesale'].includes(name)),
    )
    return
  }
  if (!matches) throw Error('Verify the deployed rules before processing catalog records.')
  if (operation === 'seed') {
    if (collections.some((name) => ['products', 'wholesale'].includes(name)))
      throw Error('Catalog already exists. Use verify.')
    const base = 'projects/' + project + '/databases/(default)/documents'
    const writes = expected.map(({ path, data }) => ({
      update: { name: base + '/' + path, fields: convertInputToValue(data).mapValue.fields },
      currentDocument: { exists: false },
    }))
    const api = new Client({
      urlPrefix: 'https://firestore.googleapis.com',
      apiVersion: 'v1',
      auth: true,
    })
    await api.post(base + ':commit', { writes }, { skipLog: { body: true, resBody: true } })
    console.log('Create-only catalog commit accepted.')
  }
  const result = await db.getDocuments(
    project,
    expected.map((item) => item.path),
  )
  const rows = new Map(
    result.documents.map((d) => {
      const { __path__, ...data } = firestoreDocumentToJson(d)
      return [__path__, data]
    }),
  )
  const count = expected.filter(({ path, data }) => isDeepStrictEqual(rows.get(path), data)).length
  console.log('Exact document matches:', count, 'of', expected.length)
  if (count !== expected.length)
    throw Error('Missing or different records. No automatic repair performed.')
}

const run = new Command('catalog').before(requireAuth).action(execute).runner()
try {
  await run({ project, nonInteractive: true, account: process.env.FIREBASE_CLI_ACCOUNT })
} catch (error) {
  console.error(
    'Catalog operation failed.',
    error.status ?? error.code ?? '',
    error.message?.split('\n')[0].slice(0, 200),
  )
  process.exitCode = 1
}
