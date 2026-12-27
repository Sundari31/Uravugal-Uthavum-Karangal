import { HeartHandshake } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate, formatPaise } from '../../utils/money.js'

export default function ActivityCard({ activity: a }) {
  return (
    <article className="card flex flex-col !p-3">
      <div className="grid h-36 place-items-center rounded-xl bg-mist text-brand"><HeartHandshake className="size-10" aria-hidden="true" /></div>
      <div className="flex flex-1 flex-col p-2">
        <p className="mt-2"><span className="chip">{a.category}</span></p>
        <h3 className="mt-2 text-lg font-semibold">{a.title}</h3>
        <p className="text-xs text-muted">{formatDate(a.activity_date)}{a.location && ` · ${a.location}`}</p>
        <p className="mt-2 flex-1 text-sm">{a.short_description}</p>
        <p className="mt-3 text-sm">Spent: <strong>{formatPaise(a.amount_utilized_paise)}</strong>
          {a.beneficiary_count != null && ` · ${a.beneficiary_count} beneficiaries`}</p>
        <Link to={`/activities/${a.slug}`} className="btn-dark mt-3">View Details</Link>
      </div>
    </article>
  )
}
