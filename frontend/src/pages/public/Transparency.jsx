import { useState } from 'react'
import { CategoryDonut, ClosingBalance, DonationGrowth, DonationsVsExpenses, Utilization } from '../../components/charts/Charts.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import { Empty, Resource } from '../../components/common/States.jsx'
import ExpenseDialog from '../../components/public/ExpenseDialog.jsx'
import RecordsTable from '../../components/public/RecordsTable.jsx'
import SummaryCards from '../../components/public/SummaryCards.jsx'
import { useApi } from '../../hooks/useApi.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { getCategories, getCategoryWise, getDonations, getExpenses, getFinanceSummary, getMonthly, getStatistics } from '../../services/api.js'
import { formatDate, formatPaise } from '../../utils/money.js'

const load = () => Promise.all([getFinanceSummary(), getStatistics(), getMonthly(), getCategoryWise()])

export default function Transparency() {
  usePageMeta('Financial Transparency', 'Verified donations, published expenses and fund balance.')
  const state = useApi(load)
  const categories = useApi(getCategories).data ?? []
  const [expense, setExpense] = useState(null)

  return (
    <>
      <PageHeader title="Financial" accent="Transparency" text="Every figure here comes from the organisation’s transaction ledger." />
      <div className="mt-6">
        <Resource state={state} skeleton="h-96">
          {([s, stats, months, spend]) => <>
            <SummaryCards items={[
              ['Total verified donations', s.total_donations_paise], ['Total refunds', s.total_refunds_paise],
              ['Net donations', s.net_donations_paise], ['Total expenses', s.total_expenses_paise],
              ['Available fund balance', s.available_balance_paise], ['Total verified contributions', stats.verified_contributions, false]]} />
            <p className="mt-3 text-xs text-muted">
              {s.last_updated ? `Last updated ${new Date(s.last_updated).toLocaleString('en-IN')}.` : 'No transactions recorded yet.'}{' '}
              Balances are calculated from records and may differ from the bank balance.
            </p>
            <div className="mt-6">
              {months.length ? (
                <div className="grid items-start gap-3 lg:grid-cols-2">
                  <DonationsVsExpenses data={months} />
                  {spend.length ? <CategoryDonut data={spend} /> : <Empty>No expenses recorded yet.</Empty>}
                  <DonationGrowth data={months} />
                  <Utilization summary={s} categories={spend} />
                  <ClosingBalance data={months} />
                </div>
              ) : <Empty>Charts will appear after the first transaction is recorded.</Empty>}
            </div>
          </>}
        </Resource>
      </div>
      <RecordsTable title="Donation records" request={getDonations} categories={categories} empty="No verified donations yet."
        columns={[['Reference', (r) => r.reference], ['Donor', (r) => r.donor_name], ['Date', (r) => formatDate(r.donation_date)],
          ['Amount', (r) => formatPaise(r.amount_paise)], ['Purpose', (r) => r.purpose], ['Status', () => <span className="chip">Verified</span>]]} />
      <RecordsTable title="Expense records" request={getExpenses} categories={categories} empty="No expenses have been published yet."
        columns={[['Reference', (r) => r.reference], ['Title', (r) => r.title], ['Category', (r) => r.category],
          ['Date', (r) => formatDate(r.expense_date)], ['Amount', (r) => formatPaise(r.amount_paise)],
          ['Description', (r) => r.description ?? '—'],
          ['Details', (r) => <button type="button" className="font-semibold underline" onClick={() => setExpense(r)}>View Details</button>]]} />
      {expense && <ExpenseDialog expense={expense} onClose={() => setExpense(null)} />}
    </>
  )
}
