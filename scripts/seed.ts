import { seedCatalog } from './seed-catalog.ts'
import { services } from '../server/db.ts'
import { loadEnv } from 'vite'
Object.assign(process.env, loadEnv('development', process.cwd(), ''))
const project = process.env.VITE_FIREBASE_PROJECT_ID
if (!project || process.argv[2] !== project)
  throw Error('Pass the configured demo project ID to confirm seeding.')
const { db } = services()
const count = await seedCatalog(db)
console.log('Created', count, 'products and wholesale records in', project)
