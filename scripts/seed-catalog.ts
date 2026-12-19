import type { Firestore } from 'firebase-admin/firestore'
import { catalog } from '../src/catalog.ts'

export function catalogDocuments() {
  return catalog.flatMap((product) => [
    { path: 'products/' + product.id, data: product },
    {
      path: 'wholesale/' + product.id,
      data: { wholesalePaise: Math.floor(product.retailPaise * 0.8) },
    },
  ])
}

export async function seedCatalog(db: Firestore) {
  const batch = db.batch()
  for (const { path, data } of catalogDocuments()) batch.create(db.doc(path), data)
  await batch.commit()
  return catalog.length
}
