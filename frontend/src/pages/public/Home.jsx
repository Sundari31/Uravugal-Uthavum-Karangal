import { Link } from 'react-router-dom'
import FinancialOverview from '../../components/public/FinancialOverview.jsx'

export default function Home() {
  return (
    <>
      <section className="rounded-3xl bg-white px-6 py-12 shadow-sm sm:px-12">
        <h1 className="max-w-2xl text-3xl font-bold leading-tight text-brand sm:text-5xl sm:leading-tight">Together, We Can Make a Difference</h1>
        <p className="mt-4 max-w-xl text-muted">
          Support people in need through your generous contributions. Every donation brings hope, and every
          contribution is managed with transparency and responsibility.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/donate" className="rounded-full bg-gold px-6 py-3 font-semibold">Donate Now</Link>
          <Link to="/transparency" className="rounded-full border-2 border-brand px-6 py-3 font-semibold text-brand">View Our Impact</Link>
        </div>
      </section>
      <section className="mt-12" aria-labelledby="overview">
        <h2 id="overview" className="mb-4 text-2xl font-bold">Financial overview</h2>
        <FinancialOverview />
      </section>
    </>
  )
}
