import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import {
  ArrowLeft,
  Box,
  House,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  UserRound,
  Wrench,
} from 'lucide-react'
import { Brand, Gate, useRecords, type Session } from './session'
import { changeQuantity, dealer, money, type Product, type Line } from './store'
import { catalog } from './catalog'
import { Account, Booking } from './account'
import { Payment } from './checkout'
import { Records } from './records'

function Photo({ item }: { item: Product }) {
  return (
    <div
      role="img"
      aria-label={item.name}
      className="photo"
      style={{
        backgroundImage: 'url(/photos/' + item.category.toLowerCase() + '.png)',
        backgroundPosition: (item.photo % 5) * 25 + '% ' + Math.floor(item.photo / 5) * 100 + '%',
      }}
    />
  )
}
const pages = { Shop: House, Cart: ShoppingBag, Orders: Box, Service: Wrench, Profile: UserRound }
type Page = keyof typeof pages | 'Checkout' | 'Receipt'
function Store({ session }: { session?: Session }) {
  const wholesale = !!session && dealer(session.access)
  const products = useRecords<Product>(session ? 'products' : '')
  const rates = useRecords<{ id: string; wholesalePaise: number }>(wholesale ? 'wholesale' : '')
  const list = session ? products.rows.filter((p) => p.active) : catalog
  const price = (p: Product) =>
    wholesale ? rates.rows.find((r) => r.id === p.id)?.wholesalePaise : p.retailPaise
  const [page, setPage] = useState<Page>('Shop')
  const [category, filter] = useState('All')
  const [search, find] = useState('')
  const [detail, open] = useState<string>()
  const [receipt, confirm] = useState('')
  const [locked, lock] = useState(false)
  const [cart, update] = useState<Line[]>([])
  const product = list.find((p) => p.id === detail)
  const count = (p: Product) => cart.find((l) => l.sku === p.id)?.quantity ?? 0
  const quantity = cart.reduce((t, l) => t + l.quantity, 0)
  const lines = list.filter((p) => count(p))
  const total = lines.reduce((t, p) => t + (price(p) ?? 0) * count(p), 0)
  const ready = lines.length === cart.length && lines.every((p) => price(p))
  const results = list.filter(
    (p) =>
      (category === 'All' || p.category === category) &&
      (p.name + ' ' + p.category).toLowerCase().includes(search.toLowerCase()),
  )
  function go(p: Page, id?: string) {
    setPage(p)
    open(id)
    window.scrollTo(0, 0)
  }
  function adjust(p: Product, qty: number) {
    update((current) => changeQuantity(current, p.id, qty))
  }
  function controls(p: Product) {
    const qty = count(p)
    return qty ? (
      <div className="step">
        <button aria-label={'Remove one ' + p.name} onClick={() => adjust(p, qty - 1)}>
          <Minus size={15} />
        </button>
        <b>{qty}</b>
        <button
          disabled={qty >= 100}
          aria-label={'Add one ' + p.name}
          onClick={() => adjust(p, qty + 1)}
        >
          <Plus size={15} />
        </button>
      </div>
    ) : (
      <button
        className="add"
        disabled={!price(p)}
        aria-label={'Add ' + p.name}
        onClick={() => adjust(p, 1)}
      >
        <Plus size={19} />
      </button>
    )
  }
  const label = (p: Product) => (price(p) ? money(price(p)!) : 'Unavailable')
  const loading = products.loading || rates.loading
  return (
    <main className="store">
      <header className="row">
        <Brand />
        <button disabled={locked} className="bag" aria-label="View cart" onClick={() => go('Cart')}>
          <ShoppingBag size={21} />
          {quantity > 0 && <b>{quantity}</b>}
        </button>
      </header>
      {(products.error || rates.error) && <p role="alert">{products.error || rates.error}</p>}
      {page === 'Shop' && !product && (
        <>
          <section className="hero">
            <small>{wholesale ? 'DEALER STORE' : 'AQUA FLOW COLLECTION'}</small>
            <h1>{wholesale ? 'Wholesale pricing' : 'Water essentials'}</h1>
            <p>
              {wholesale
                ? 'Choose up to 100 units per item.'
                : 'Purifiers, parts and more for your home.'}
            </p>
          </section>
          <label className="search">
            <Search size={20} />
            <input
              type="search"
              placeholder="Search products"
              aria-label="Search products"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          <div className="categories">
            {['All', ...new Set(list.map((p) => p.category))].map((c) => (
              <button key={c} className={category === c ? '' : 'plain'} onClick={() => filter(c)}>
                {c}
              </button>
            ))}
          </div>
          <div className="row">
            <h2>{category === 'All' ? 'All products' : category}</h2>
            <small>
              {results.length} {results.length === 1 ? 'item' : 'items'}
            </small>
          </div>
          {loading ? (
            <p>Loading products…</p>
          ) : !results.length ? (
            <p className="card">
              {list.length
                ? 'Try another search or category.'
                : 'Catalog unavailable. Check the product seed.'}
            </p>
          ) : (
            <section className="grid">
              {results.map((p) => (
                <article className="card item" key={p.id}>
                  <button className="tile" onClick={() => go('Shop', p.id)}>
                    <Photo item={p} />
                    <small>{p.category}</small>
                    <h3>{p.name}</h3>
                  </button>
                  <div className="row price">
                    <strong>{label(p)}</strong>
                    {controls(p)}
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
      {product && (
        <>
          <button className="plain" onClick={() => go('Shop')}>
            <ArrowLeft size={17} /> All products
          </button>
          <article className="card detail">
            <Photo item={product} />
            <span className="badge">{product.category}</span>
            <h1>{product.name}</h1>
            <small>{product.id}</small>
            <p>{product.description}</p>
            <div className="row">
              <h2>{label(product)}</h2>
              {controls(product)}
            </div>
            {wholesale && (
              <button className="muted" onClick={() => adjust(product, 10)}>
                Set bulk quantity to 10
              </button>
            )}
            <button
              onClick={() => {
                if (!count(product)) adjust(product, 1)
                go('Cart')
              }}
              disabled={!price(product)}
            >
              Continue to cart
            </button>
          </article>
        </>
      )}
      {page !== 'Shop' && <h1>{page}</h1>}
      {page === 'Cart' && (
        <>
          {lines.map((p) => (
            <article className="row card line" key={p.id}>
              <Photo item={p} />
              <div>
                <b>{p.name}</b>
                <p>{label(p)} each</p>
              </div>
              {controls(p)}
            </article>
          ))}
          {!cart.length ? (
            <section className="card">
              <p>Your cart is empty.</p>
              <button onClick={() => go('Shop')}>Browse products</button>
            </section>
          ) : (
            <section className="card">
              <div className="row">
                <h2>Total</h2>
                <strong>{money(total)}</strong>
              </div>
              {!ready && (
                <p role="alert">
                  A product or price is unavailable. Clear the cart to start again.
                </p>
              )}
              {session ? (
                <button disabled={!ready} onClick={() => go('Checkout')}>
                  Continue to checkout
                </button>
              ) : (
                <p>Sign in to place a test order.</p>
              )}
              <button className="plain" onClick={() => update([])}>
                Clear cart
              </button>
            </section>
          )}
        </>
      )}
      {session && page === 'Checkout' && (
        <Payment
          lock={lock}
          cart={cart}
          total={total}
          complete={(id) => {
            confirm(id)
            update([])
            go('Receipt')
          }}
        />
      )}
      {page === 'Receipt' && (
        <section className="card">
          <h2>Test payment confirmed</h2>
          <p>Order ID</p>
          <strong>{receipt}</strong>
          <button onClick={() => go('Orders')}>View orders</button>
        </section>
      )}
      {session && page === 'Orders' && <Records type="orders" uid={session.user.uid} />}
      {session && page === 'Service' && (
        <>
          <Booking uid={session.user.uid} products={list} />
          <h2>Your requests</h2>
          <Records type="serviceRequests" uid={session.user.uid} />
        </>
      )}
      {session && page === 'Profile' && <Account {...session} />}
      <nav inert={locked}>
        {Object.entries(pages)
          .filter(([name]) => session || name === 'Cart' || name === 'Shop')
          .map(([name, Icon]) => (
            <button
              key={name}
              className={page === name ? 'active' : ''}
              onClick={() => go(name as Page)}
            >
              <Icon size={21} />
              {name}
            </button>
          ))}
      </nav>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(
  <Gate preview={<Store />}>{(s) => <Store session={s} />}</Gate>,
)
