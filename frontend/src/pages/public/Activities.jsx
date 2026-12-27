import { useCallback, useState } from 'react'
import PageHeader from '../../components/common/PageHeader.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import { Resource } from '../../components/common/States.jsx'
import ActivityCard from '../../components/public/ActivityCard.jsx'
import { useApi } from '../../hooks/useApi.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { getActivities, getCategories } from '../../services/api.js'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const YEARS = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i)

export default function Activities() {
  usePageMeta('Our Activities')
  const [filters, setFilters] = useState({ category_id: '', year: '', month: '' })
  const [page, setPage] = useState(1)
  const categories = useApi(getCategories)
  const load = useCallback(() => getActivities({
    ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page,
  }), [filters, page])
  const state = useApi(load)
  const select = (key, label, options) => (
    <label className="text-sm">{label}
      <select className="field" value={filters[key]} onChange={(e) => { setFilters({ ...filters, [key]: e.target.value }); setPage(1) }}>
        <option value="">All</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  )

  return (
    <>
      <PageHeader title="Our" accent="Activities" text="Welfare work we have carried out, with the amount spent on each." />
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {select('category_id', 'Category', (categories.data ?? []).map((c) => [c.id, c.name]))}
        {select('year', 'Year', YEARS.map((y) => [y, y]))}
        {select('month', 'Month', MONTHS.map((m, i) => [i + 1, m]))}
      </div>
      <div className="mt-4">
        <Resource state={state} isEmpty={(d) => !d.total} empty="No published activities to show.">
          {(d) => <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{d.items.map((a) => <ActivityCard key={a.slug} activity={a} />)}</div>
            <Pagination page={d.page} pageSize={d.page_size} total={d.total} onChange={setPage} />
          </>}
        </Resource>
      </div>
    </>
  )
}
