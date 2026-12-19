import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Brand, Gate, logout, useAction, useRecords } from './session'
import { api } from './firebase'
import { Records } from './records'

function Dealers() {
  const list = useRecords<{ role: string; id: string; decision: string; email: string }>('access')
  const action = useAction()
  const dealers = list.rows.filter((r) => r.role === 'dealer')
  return (
    <section className="records">
      {(list.error || action.error) && <p role="alert">{list.error || action.error}</p>}
      {!dealers.length && <p>{list.loading ? 'Loading applications…' : 'No applications yet.'}</p>}
      {dealers.map((r) => (
        <article className="card" key={r.id}>
          <div className="row">
            <strong>{r.email}</strong>
            <span className="badge">{r.decision}</span>
          </div>
          <small>{r.id}</small>
          {r.decision === 'pending' && (
            <div className="row">
              {['approved', 'rejected'].map((decision) => (
                <button
                  key={decision}
                  disabled={action.busy}
                  className={decision === 'approved' ? '' : 'muted'}
                  onClick={() =>
                    action.run(async () => {
                      await api('decide', { id: r.id, decision })
                    })
                  }
                >
                  {decision === 'approved' ? 'Approve' : 'Reject'}
                </button>
              ))}
            </div>
          )}
        </article>
      ))}
    </section>
  )
}
function Desk() {
  const [tab, set] = useState('Orders')
  return (
    <main className="desk">
      <header className="row">
        <Brand />
        <button className="plain" onClick={logout}>
          Sign out
        </button>
      </header>
      <small>OPERATIONS DESK</small>
      <h1>{tab}</h1>
      <div className="categories">
        {['Orders', 'Dealers', 'Service desk'].map((t) => (
          <button key={t} className={tab === t ? '' : 'plain'} onClick={() => set(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Dealers' ? (
        <Dealers />
      ) : (
        <Records key={tab} type={tab === 'Orders' ? 'orders' : 'serviceRequests'} />
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Gate admin>{() => <Desk />}</Gate>)
