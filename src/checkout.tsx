import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Checkout } from 'capacitor-razorpay'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { api } from './firebase'
import { useAction } from './session'
import { money, type Line } from './store'

type Intent = { attemptId: string; amount: number; key: string; currency: string; order_id: string }
type Evidence = { attemptId: string; razorpay_payment_id: string; razorpay_signature: string }
export function Payment({
  cart,
  total,
  complete,
  lock,
}: {
  cart: Line[]
  total: number
  complete: (id: string) => void
  lock: (state: boolean) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const [pin, setPin] = useState<L.LatLng>()
  const [tilesFailed, fail] = useState(false)
  const [pending, save] = useState<Evidence>()
  const { run, busy, error } = useAction()
  useEffect(() => {
    lock(busy || Boolean(pending))
    return () => lock(false)
  }, [busy, pending, lock])
  useEffect(() => {
    const map = L.map(container.current!).setView([13.022, 80.225], 13)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    })
      .on('tileerror', () => fail(true))
      .addTo(map)
    const marker = L.circleMarker([0, 0], {
      color: 'white',
      fillColor: '#006fce',
      fillOpacity: 1,
      radius: 10,
    })
    map.on('click', (e) => {
      marker.setLatLng(e.latlng).addTo(map)
      setPin(e.latlng)
    })
    return () => {
      map.remove()
    }
  }, [])
  async function verify(evidence: Evidence) {
    const { orderId } = await api<{ orderId: string }>('verify', evidence)
    complete(orderId)
  }
  return (
    <form
      className="card"
      onSubmit={(event) => {
        event.preventDefault()
        const text = new FormData(event.currentTarget).get('address')
        void run(async () => {
          if (pending) return verify(pending)
          if (!pin) throw Error('Tap the map to choose your delivery point.')
          if (Capacitor.getPlatform() !== 'android')
            throw Error('Use the Android app for Razorpay test checkout.')
          const { attemptId, ...intent } = await api<Intent>('checkout', {
            requestKey: crypto.randomUUID(),
            lines: cart,
            expectedAmount: total,
            address: { text, lat: pin.lat, lng: pin.lng },
          })
          if (!intent.key.startsWith('rzp_test_') || intent.amount !== total)
            throw Error('Unexpected payment settings.')
          const options = {
            ...intent,
            amount: String(total),
            name: 'Aqua Flow',
            description: 'Test order',
            theme: { color: '#006d79' },
          }
          const result = await Checkout.open(options).catch(() => {
            throw Error('Payment cancelled or unsuccessful. Your cart is unchanged.')
          })
          const data =
            typeof result.response === 'string' ? JSON.parse(result.response) : result.response
          const evidence = {
            attemptId,
            razorpay_payment_id: data.razorpay_payment_id,
            razorpay_signature: data.razorpay_signature,
          }
          save(evidence)
          await verify(evidence)
        })
      }}
    >
      <h2>Delivery address</h2>
      <label>
        Flat, street, city and PIN code
        <textarea
          name="address"
          minLength={8}
          maxLength={240}
          required
          readOnly={Boolean(pending) || busy}
        />
      </label>
      <div className="map" inert={busy || Boolean(pending)} ref={container} />
      <small>
        {pin ? pin.lat.toFixed(5) + ', ' + pin.lng.toFixed(5) : 'Tap the map to place a delivery pin.'}
      </small>
      {tilesFailed && <p role="alert">Some map tiles could not load. Check your network.</p>}
      {error && <p role="alert">{error}</p>}
      {pending && <p>Payment returned. Keep this screen open and retry verification only.</p>}
      <button disabled={busy}>
        {busy ? 'Processing…' : pending ? 'Retry verification' : 'Pay ' + money(total) + ' · Test mode'}
      </button>
    </form>
  )
}
