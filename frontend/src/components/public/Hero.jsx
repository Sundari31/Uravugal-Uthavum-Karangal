import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApi } from '../../hooks/useApi.js'
import { getFinanceSummary, getStatistics } from '../../services/api.js'
import { formatPaise } from '../../utils/money.js'
import HeroArt from './HeroArt.jsx'

const load = () => Promise.all([getFinanceSummary(), getStatistics()])

export default function Hero() {
  const { data, loading, error, retry } = useApi(load)
  const [summary, stats] = data ?? []
  const value = (v) => (loading ? <span className="block h-9 w-24 animate-pulse rounded bg-black/10" /> : error ? '—' : v)

  return (
    <section className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
      <div className="relative flex min-h-[32rem] flex-col justify-between overflow-hidden rounded-3xl bg-brand p-6 text-white sm:p-8">
        <svg aria-hidden="true" viewBox="0 0 500 500" className="pointer-events-none absolute -left-10 top-16 w-[110%] text-white/5">
          <path d="M20 330C90 130 330 90 390 210s-110 220-190 140S240 90 480 40" fill="none" stroke="currentColor" strokeWidth="34" strokeLinecap="round" />
        </svg>
        <div className="relative">
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl sm:leading-tight">
            <span className="text-lime">Together,</span> We Can Make a <span className="text-lime">Difference</span>
          </h1>
          <p className="mt-4 max-w-md text-sm text-white/80">
            Support people in need through your generous contributions. Every donation brings hope, and every
            contribution is managed with transparency and responsibility.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/donate" className="btn-lime">Donate Now <ArrowRight className="size-4" aria-hidden="true" /></Link>
            <Link to="/transparency" className="btn border border-white/40 hover:bg-white/10">View Our Impact</Link>
          </div>
        </div>
        <dl aria-busy={loading} className="relative mt-10 grid gap-3 sm:grid-cols-[1.5fr_1fr]">
          <div className="rounded-2xl bg-white p-4 text-ink">
            <dt><span className="chip">Available fund balance</span></dt>
            <dd className="mt-2 font-heading text-3xl font-bold text-brand">{value(summary && formatPaise(summary.available_balance_paise))}</dd>
            <dd className="mt-1 text-xs text-muted">Calculated from our records; may differ from the bank balance.</dd>
          </div>
          <div className="rounded-2xl bg-white p-4 text-ink">
            <dt><span className="chip">Donors</span></dt>
            <dd className="mt-2 font-heading text-3xl font-bold text-brand">{value(stats?.total_donors)}</dd>
            {error && <dd><button type="button" onClick={retry} className="mt-1 text-xs underline">Retry figures</button></dd>}
          </div>
        </dl>
      </div>
      <div className="min-h-80 lg:relative">
        <div className="h-80 lg:absolute lg:inset-0 lg:h-full"><HeroArt /></div>
      </div>
    </section>
  )
}
