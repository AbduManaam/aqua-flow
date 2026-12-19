import { money, transitions, type Line } from './store'
import { useRecords, useAction } from './session'
import { api } from './firebase'
type RecordItem = {
  id: string
  status: string
  sku: string
  issue: string
  amount: number
  buyerType: string
  uid: string
  delivery?: { text: string }
  date?: { toDate: () => Date }
  lines?: (Line & { name: string; unitPaise: number })[]
}
export function Records({ type, uid }: { type: keyof typeof transitions; uid?: string }) {
  const { rows, error, loading } = useRecords<RecordItem>(type, uid)
  const action = useAction()
  return (
    <section className="records">
      {(error || action.error) && <p role="alert">{error || action.error}</p>}
      {!error && !rows.length && (
        <p className="card">
          {loading ? 'Loading…' : type === 'orders' ? 'No orders yet.' : 'No service requests yet.'}
        </p>
      )}
      {rows.map((row) => {
        const states = transitions[type],
          next = states[states.indexOf(row.status) + 1]
        return (
          <article className="card" key={row.id}>
            <div className="row">
              <strong>{row.issue || money(row.amount)}</strong>
              <span className="badge">{row.status}</span>
            </div>
            <small>{row.id}</small>
            {type === 'orders' ? (
              <>
                <p>
                  {row.buyerType} · {row.delivery?.text}
                </p>
                {row.lines?.map((line) => (
                  <div className="row" key={line.sku}>
                    {line.quantity} × {line.name}
                    <b>{money(line.quantity * line.unitPaise)}</b>
                  </div>
                ))}
              </>
            ) : (
              <p>
                {row.sku} · {row.date?.toDate().toLocaleString()}
              </p>
            )}
            {!uid && (
              <>
                <small>Buyer · {row.uid}</small>
                {next && (
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        await api('status', { id: row.id, type, status: next })
                      })
                    }
                  >
                    Mark {next}
                  </button>
                )}
              </>
            )}
          </article>
        )
      })}
    </section>
  )
}
