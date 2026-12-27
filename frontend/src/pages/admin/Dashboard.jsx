import { useCallback } from 'react'
import { CategoryDonut, DonationsVsExpenses } from '../../components/charts/Charts.jsx'
import { Empty, Resource } from '../../components/common/States.jsx'
import SummaryCards from '../../components/public/SummaryCards.jsx'
import { useApi } from '../../hooks/useApi.js'
import { getCategoryWise, getDashboard, getMonthly } from '../../services/api.js'
import { useAuth } from '../../store/auth.js'
import { formatDate, formatPaise } from '../../utils/money.js'

function Recent({ title, rows, empty }) {
  return (
    <section className="card min-w-0">
      <h2 className="font-semibold">{title}</h2>
      {rows.length ? (
        <ul className="divide-y divide-black/5 text-sm">
          {rows.map((r) => (
            <li key={r.reference} className="flex justify-between gap-3 py-3">
              <span className="min-w-0 break-words">{r.title}<span className="block text-xs text-muted">{formatDate(r.date)} · {r.status}</span></span>
              <strong>{formatPaise(r.amount_paise)}</strong>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-muted">{empty}</p>}
    </section>
  )
}

export default function Dashboard() {
  const expire = useAuth((s) => s.expire)
  // A 401 that survives the automatic refresh means the session has ended.
  const load = useCallback(() => Promise.all([getDashboard(), getMonthly(), getCategoryWise()]).catch((error) => {
    if (error.response?.status === 401) expire()
    throw error
  }), [expire])
  const state = useApi(load)

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Dashboard</h1>
      <Resource state={state} skeleton="h-96">
        {([d, months, spend]) => <>
          <SummaryCards items={[
            ['Total verified donations', d.summary.total_donations_paise], ["Today's donations", d.today_donations_paise],
            ["This month's donations", d.month_donations_paise], ['Total expenses', d.summary.total_expenses_paise],
            ["This month's expenses", d.month_expenses_paise], ['Available fund balance', d.summary.available_balance_paise],
            ['Pending donation verifications', d.pending_verifications, false], ['Published activities', d.published_activities, false],
            ['Unread enquiries', d.unread_enquiries, false]]} />
          <p className="card mt-3 text-sm"><strong>Pending actions:</strong> {d.pending_verifications} donations to verify, {d.draft_expenses} draft expenses, {d.unread_enquiries} unread enquiries.</p>
          <div className="mt-3 grid items-start gap-3 xl:grid-cols-2">
            {months.length ? <DonationsVsExpenses data={months} /> : <Empty>The monthly chart appears after the first transaction.</Empty>}
            {spend.length ? <CategoryDonut data={spend} /> : <Empty>No expenses recorded yet.</Empty>}
            <Recent title="Recent donations" rows={d.recent_donations} empty="No donations yet." />
            <Recent title="Recent expenses" rows={d.recent_expenses} empty="No expenses yet." />
          </div>
        </>}
      </Resource>
    </>
  )
}
