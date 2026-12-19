import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { loadEnv } from 'vite'
import { generateImage, selection, upload } from './pipeline.ts'

Object.assign(process.env, loadEnv('development', process.cwd(), ''))
const { day, product } = selection(new Date())
const folder = 'evidence/private'
const prefix = folder + '/' + day + '-' + product.id
await mkdir(folder, { recursive: true })
console.log('Preview only', day, product.id, product.name)
const args = process.argv.slice(2)
if (args.length > 1 || (args.length && args[0] !== '--reuse'))
  throw Error('Use npm run social:preview or npm run social:retry')
const reuse = args[0] === '--reuse'
if (existsSync(prefix + '-url.txt'))
  throw Error('Preview already delivered. Inspect the saved URL before uploading again.')
const original = prefix + '-workers.jpg'
if (!reuse && existsSync(original))
  throw Error('Preview saved already. Use npm run social:retry after a confirmed upload rejection.')
const image = reuse ? await readFile(original) : await generateImage(product)
if (!reuse) await writeFile(original, image, { flag: 'wx' })
console.log(reuse ? 'Reusing Workers AI JPEG' : 'Workers AI JPEG saved', image.length, 'bytes')
const { url, jpeg } = await upload(image)
await writeFile(prefix + '-public.jpg', jpeg)
await writeFile(prefix + '-url.txt', url)
console.log('Cloudinary anonymous JPEG download passed', jpeg.length, 'bytes')
