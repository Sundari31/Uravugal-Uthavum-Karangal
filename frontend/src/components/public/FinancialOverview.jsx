import { getFinanceSummary, getStatistics } from '../../services/api.js'
import { useApi } from '../../hooks/useApi.js'
import { formatPaise } from '../../utils/money.js'

const load = () => Promise.all([getFinanceSummary(), getStatistics()])

export default function FinancialOverview() {
  const { data, error, loading, retry } = useApi(load)

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-danger/30 bg-white p-6">
        <p>We could not load the financial figures.</p>
        <button type="button" onClick={retry} className="mt-3 rounded-full bg-brand px-4 py-2 text-sm text-white">Try again</button>
      </div>
    )
  }

  const [summary, stats] = data ?? []
  const cards = [
    ['Total donations received', summary && formatPaise(summary.total_donations_paise)],
    ['Total expenses', summary && formatPaise(summary.total_expenses_paise)],
    ['Available fund balance', summary && formatPaise(summary.available_balance_paise)],
    ['Total donors', stats?.total_donors],
    ['Welfare activities completed', stats?.activities_completed],
  ]

  return (
    <>
      <dl aria-busy={loading} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white p-5 shadow-sm">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-2 font-heading text-2xl font-bold text-brand">
              {loading ? <span className="block h-8 w-24 animate-pulse rounded bg-black/10" /> : value}
            </dd>
          </div>
        ))}
      </dl>
      {summary && (
        <p className="mt-3 text-xs text-muted">
          {summary.last_updated
            ? `Last updated ${new Date(summary.last_updated).toLocaleString('en-IN')}`
            : 'No transactions recorded yet.'}
          {' '}Balances are calculated from our records and may differ from the bank balance.
        </p>
      )}
    </>
  )
}
