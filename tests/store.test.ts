import { it, expect } from 'vitest'
import { catalog } from '../src/catalog'
import { address, changeQuantity, items, quote, validTransition } from '../src/store'
import { existsSync } from 'node:fs'
const customer = { role: 'customer' } as const
const dealer = { role: 'dealer', decision: 'approved' } as const
const sku = catalog[0].id
const one = [{ sku, quantity: 1 }]
it('ships 50 unique products with matching sprite coordinates', () => {
  expect(new Set(catalog.map((p) => p.id)).size).toBe(50)
  expect(new Set(catalog.map((p) => p.name)).size).toBe(50)
  expect(new Set(catalog.map((p) => p.category + p.photo)).size).toBe(50)
  for (const p of catalog) {
    expect(p.photo).toBeLessThan(10)
    expect(existsSync('public/photos/' + p.category.toLowerCase() + '.png')).toBe(true)
  }
})
it('supports edits and removal without duplicate lines', () => {
  const cart = changeQuantity(one, sku, 3)
  expect(quote(cart, [{ ...catalog[0], retailPaise: 12345 }], customer, {}).amount).toEqual(37035)
  expect(changeQuantity(cart, sku, 0)).toEqual([])
})
it.each([-1, 0, 0.5, 101, NaN, Infinity, '3'])('rejects quantity %s', (quantity) =>
  expect(() => items([{ sku, quantity: quantity as number }])).toThrow(),
)
it('rejects duplicate, empty, unknown and unavailable products', () => {
  expect(() => items([...one, ...one])).toThrow()
  expect(() => items([])).toThrow()
  expect(() => quote(one, [], customer, {})).toThrow()
  expect(() => quote(one, [{ ...catalog[0], active: false }], customer, {})).toThrow()
})
it('ignores submitted prices and checks dealer status', () => {
  const fake = [{ sku, quantity: 1, unitPaise: 1, role: 'dealer' }]
  expect(quote(fake, catalog, customer, { [sku]: 90000 }).amount).toBe(1199000)
  expect(quote(fake, catalog, dealer, { [sku]: 90000 }).amount).toBe(90000)
  expect(() => quote(fake, catalog, { role: 'dealer', decision: 'rejected' }, {})).toThrow()
  expect(() => quote(fake, catalog, dealer, {})).toThrow()
})
it('requires both a location and usable address', () => {
  const pin = { lat: 13, lng: 80, text: ' Demo address ' }
  expect(address(pin).text).toBe('Demo address')
  for (const invalid of [{ lat: NaN }, { lng: 181 }, { lat: -91 }, { text: ' ' }])
    expect(() => address({ ...pin, ...invalid })).toThrow()
})
it('enforces transitions', () => {
  expect(validTransition('orders', 'paid', 'processing')).toBe(true)
  expect(validTransition('orders', 'shipped', 'paid')).toBe(false)
  expect(validTransition('serviceRequests', 'open', 'resolved')).toBe(false)
})
