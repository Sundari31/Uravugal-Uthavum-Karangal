import { BookOpen, HandHeart, HeartPulse, LifeBuoy, Users, Utensils, Wallet } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { Loading, Resource } from '../../components/common/States.jsx'
import ActivityCard from '../../components/public/ActivityCard.jsx'
import Hero from '../../components/public/Hero.jsx'
import SummaryCards from '../../components/public/SummaryCards.jsx'
import { useApi } from '../../hooks/useApi.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { getActivities, getCategories, getDonations, getExpenses, getFinanceSummary, getMonthly, getStatistics } from '../../services/api.js'
import { formatDate, formatPaise } from '../../utils/money.js'

const Chart = lazy(() => import('../../components/charts/Charts.jsx').then((m) => ({ default: m.DonationsVsExpenses })))
const ICONS = { utensils: Utensils, 'graduation-cap': BookOpen, 'heart-pulse': HeartPulse, 'hand-heart': HandHeart, 'life-buoy': LifeBuoy, users: Users }
const loadTotals = () => Promise.all([getFinanceSummary(), getStatistics()])
const loadActivities = () => getActivities({ page_size: 3 })
const loadExpenses = () => getExpenses({ page_size: 4 })
const loadDonations = () => getDonations({ page_size: 4 })

function Section({ title, link, children }) {
  return (
    <section className="mt-14">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
        {link && <Link to={link[0]} className="text-sm font-semibold text-brand underline">{link[1]}</Link>}
      </div>
      {children}
    </section>
  )
}

function Rows({ items, render }) {
  return <ul className="card divide-y divide-black/5">{items.map((i) => <li key={i.reference} className="flex justify-between gap-3 py-3 text-sm">{render(i)}</li>)}</ul>
}

export default function Home() {
  usePageMeta('Home', 'Donate and see how every rupee is received and spent.')
  const totals = useApi(loadTotals)
  const categories = useApi(getCategories)
  const activities = useApi(loadActivities)
  const monthly = useApi(getMonthly)
  const expenses = useApi(loadExpenses)
  const donations = useApi(loadDonations)

  return (
    <>
      <Hero />
      <Section title="Financial overview">
        <Resource state={totals}>
          {([s, stats]) => <SummaryCards items={[
            ['Total donations received', s.total_donations_paise], ['Total expenses', s.total_expenses_paise],
            ['Available fund balance', s.available_balance_paise], ['Total donors', stats.total_donors, false],
            ['Welfare activities completed', stats.activities_completed, false]]} />}
        </Resource>
      </Section>
      <Section title="About us" link={['/about', 'Read More']}>
        <p className="max-w-3xl text-muted">Uravugal Uthavum Karangal is a charitable initiative that collects contributions for welfare work and records how each one is used.</p>
      </Section>
      <Section title="Our areas of support">
        <Resource state={categories}>
          {(list) => (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.filter((c) => c.name !== 'General Fund').map((c) => {
                const Icon = ICONS[c.icon] ?? Wallet
                return <li key={c.id} className="card flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full bg-lime text-brand"><Icon className="size-5" aria-hidden="true" /></span>
                  <h3 className="font-semibold">{c.name}</h3>
                </li>
              })}
            </ul>
          )}
        </Resource>
      </Section>
      <Section title="How it works">
        <ol className="grid gap-3 md:grid-cols-3">
          {[['You Donate', 'Contribute an amount of your choice.'], ['We Help', 'The organisation uses funds for welfare activities.'],
            ['You See the Impact', 'Track donations, expenses and supporting documents.']].map(([h, t], i) => (
            <li key={h} className="rounded-2xl bg-mist p-6"><span className="chip">Step {i + 1}</span><h3 className="mt-3 text-lg font-semibold">{h}</h3><p className="mt-1 text-sm text-muted">{t}</p></li>
          ))}
        </ol>
      </Section>
      <Section title="Recent welfare activities" link={['/activities', 'All activities']}>
        <Resource state={activities} isEmpty={(d) => !d.total} empty="No activities have been published yet.">
          {(d) => <div className="grid gap-3 md:grid-cols-3">{d.items.map((a) => <ActivityCard key={a.slug} activity={a} />)}</div>}
        </Resource>
      </Section>
      <Section title="Where the money goes" link={['/transparency', 'View Full Transparency Dashboard']}>
        <div className="grid items-start gap-3 lg:grid-cols-2">
          <Resource state={monthly} isEmpty={(d) => !d.length} empty="The chart will appear after the first transaction is recorded.">
            {(d) => <Suspense fallback={<Loading className="h-64" />}><Chart data={d} /></Suspense>}
          </Resource>
          <Resource state={expenses} isEmpty={(d) => !d.total} empty="No expenses have been published yet.">
            {(d) => <Rows items={d.items} render={(e) => <><span>{e.title}<span className="block text-xs text-muted">{formatDate(e.expense_date)}</span></span><strong>{formatPaise(e.amount_paise)}</strong></>} />}
          </Resource>
        </div>
      </Section>
      <Section title="Recent contributions">
        <Resource state={donations} isEmpty={(d) => !d.total} empty="No verified contributions yet.">
          {(d) => <Rows items={d.items} render={(x) => <><span>{x.donor_name}<span className="block text-xs text-muted">{x.purpose} · {formatDate(x.donation_date)}</span></span><strong>{formatPaise(x.amount_paise)}</strong></>} />}
        </Resource>
      </Section>
      <section className="mt-14 rounded-3xl bg-lime px-6 py-12 text-center text-brand">
        <h2 className="text-3xl font-bold">Small Contributions. Meaningful Changes.</h2>
        <Link to="/donate" className="btn-dark mt-6">Donate Now</Link>
      </section>
    </>
  )
}
