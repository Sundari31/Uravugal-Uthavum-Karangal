import { formatPaise } from '../../utils/money.js'

export default function SummaryCards({ items }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value, isMoney = true]) => (
        <div key={label} className="card">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="mt-2 font-heading text-2xl font-bold text-brand">{isMoney ? formatPaise(value) : value}</dd>
        </div>
      ))}
    </dl>
  )
}
