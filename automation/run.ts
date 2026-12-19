import { createListener } from './listener.ts'
import { loadEnv } from 'vite'
import { daily, selection, setting } from './pipeline.ts'
Object.assign(process.env, loadEnv('development', process.cwd(), ''))
if (!process.argv.includes('--listen')) {
  const { day, product } = selection(new Date())
  console.log('Dry run. No network calls.', day, product.id, product.name)
} else {
  const token = setting('SOCIAL_TRIGGER_SECRET')
  createListener(token, daily).listen(8788, '127.0.0.1', () =>
    console.log('Local daily trigger listening on port 8788'),
  )
}
