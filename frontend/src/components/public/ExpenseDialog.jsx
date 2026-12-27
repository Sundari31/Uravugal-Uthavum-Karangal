import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, formatPaise } from '../../utils/money.js'

export default function ExpenseDialog({ expense: e, onClose }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.showModal?.() }, [])
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="expense-title"
      className="m-auto w-[min(32rem,92vw)] rounded-3xl p-6 backdrop:bg-black/50">
      <h2 id="expense-title" className="text-xl font-bold">{e.title}</h2>
      <p className="mt-1 font-heading text-3xl font-bold text-brand">{formatPaise(e.amount_paise)}</p>
      <dl className="mt-4 space-y-2 text-sm">
        {[['Reference', e.reference], ['Date', formatDate(e.expense_date)], ['Category', e.category],
          ['Purpose', e.description || 'Not provided'], ['Verification', 'Verified and posted']].map(([k, v]) => (
          <div key={k} className="grid grid-cols-[8rem_1fr] gap-2"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      {e.activity_slug && <Link to={`/activities/${e.activity_slug}`} className="mt-3 block text-sm underline">Related activity: {e.activity_title}</Link>}
      <p className="mt-3 text-sm text-muted">No supporting documents have been published for this expense.</p>
      <form method="dialog"><button className="btn-dark mt-4">Close</button></form>
    </dialog>
  )
}
