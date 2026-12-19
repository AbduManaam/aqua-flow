export type Product = {
  id: string
  name: string
  category: string
  description: string
  retailPaise: number
  active: boolean
  photo: number
}
export type Line = { sku: string; quantity: number }
export type Access = {
  role: 'customer' | 'dealer' | 'admin'
  decision?: 'pending' | 'approved' | 'rejected'
}
export type Address = { text: string; lat: number; lng: number }
export const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(value / 100)
export const dealer = (access: Access) => access.role === 'dealer' && access.decision === 'approved'
export const transitions = {
  orders: ['paid', 'processing', 'shipped', 'delivered'],
  serviceRequests: ['open', 'assigned', 'resolved'],
}
export class Problem extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}
export function requireValue(condition: unknown, msg: string, status = 400): asserts condition {
  if (!condition) throw new Problem(msg, status)
}
export function cleanText(value: unknown, min: number, max: number) {
  requireValue(
    typeof value === 'string' && value.trim().length >= min && value.trim().length <= max,
    'Check the length of your input.',
  )
  return value.trim()
}
export function address(input: Address): Address {
  requireValue(
    input &&
      Number.isFinite(input.lat) &&
      Math.abs(input.lat) <= 90 &&
      Number.isFinite(input.lng) &&
      Math.abs(input.lng) <= 180,
    'Choose a valid delivery pin.',
  )
  return { text: cleanText(input.text, 8, 240), lat: input.lat, lng: input.lng }
}
export function items(lines: Line[]) {
  requireValue(
    Array.isArray(lines) && lines.length > 0 && lines.length <= 60,
    'Select between 1 and 60 products.',
  )
  const seen = new Set<string>()
  return lines.map((line) => {
    requireValue(
      line && typeof line.sku === 'string' && /^af-[0-9]{3}$/.test(line.sku) && !seen.has(line.sku),
      'Invalid or repeated item.',
    )
    requireValue(
      Number.isSafeInteger(line.quantity) && line.quantity > 0 && line.quantity <= 100,
      'Quantity must be between 1 and 100.',
    )
    seen.add(line.sku)
    return { sku: line.sku, quantity: line.quantity }
  })
}
export function quote(
  lines: Line[],
  catalog: Product[],
  access: Access,
  wholesale: Record<string, number>,
) {
  requireValue(access.role === 'customer' || dealer(access), 'Dealer approval required.', 403)
  const snapshots = items(lines).map(({ sku, quantity }) => {
    const product = catalog.find((p) => p.id === sku && p.active)
    requireValue(product, 'Product is unavailable.', 409)
    const unitPaise = dealer(access) ? wholesale[sku] : product.retailPaise
    requireValue(
      Number.isSafeInteger(unitPaise) &&
        unitPaise > 0 &&
        (!dealer(access) || unitPaise < product.retailPaise),
      'Price unavailable.',
      409,
    )
    return { sku, quantity, name: product.name, unitPaise }
  })
  const amount = snapshots.reduce((sum, item) => sum + item.quantity * item.unitPaise, 0)
  requireValue(Number.isSafeInteger(amount) && amount <= 2147483647, 'Order exceeds checkout limit.')
  return { lines: snapshots, amount, currency: 'INR', buyerType: access.role }
}
export function changeQuantity(cart: Line[], sku: string, quantity: number) {
  const others = cart.filter((l) => l.sku !== sku)
  return quantity === 0 ? others : items([...others, { sku, quantity }])
}
export function validTransition(type: keyof typeof transitions, current: string, next: string) {
  const states = transitions[type]
  return states.includes(current) && states.indexOf(next) === states.indexOf(current) + 1
}
