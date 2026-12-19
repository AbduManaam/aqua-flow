import { loadEnv } from 'vite'
import { checkInstagram } from './pipeline.ts'

Object.assign(process.env, loadEnv('development', process.cwd(), ''))
const { used, total } = await checkInstagram()
console.log(
  'Facebook Graph v27.0 GET checks passed. Both grants and account matched. Quota',
  used,
  '/',
  total,
)
