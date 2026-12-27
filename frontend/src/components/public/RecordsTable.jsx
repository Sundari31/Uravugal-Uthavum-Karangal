import { useCallback, useState } from 'react'
import { useApi } from '../../hooks/useApi.js'
import { useDebounce } from '../../hooks/useDebounce.js'
import Pagination from '../common/Pagination.jsx'
import { Resource } from '../common/States.jsx'

const PAGE_SIZE = 10

export default function RecordsTable({ title, request, columns, categories, empty }) {
  const [filters, setFilters] = useState({ q: '', category_id: '', date_from: '', date_to: '', sort: '-date' })
  const [page, setPage] = useState(1)
  const q = useDebounce(filters.q)
  const { category_id, date_from, date_to, sort } = filters
  const load = useCallback(() => request({
    q: q || undefined, category_id: category_id || undefined, date_from: date_from || undefined,
    date_to: date_to || undefined, sort, page, page_size: PAGE_SIZE,
  }), [request, q, category_id, date_from, date_to, sort, page])
  const state = useApi(load)
  const set = (key) => (e) => { setFilters({ ...filters, [key]: e.target.value }); setPage(1) }
  const filtered = q || category_id || date_from || date_to

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold">{title}</h2>
      <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
        <label>Search<input type="search" className="field" value={filters.q} onChange={set('q')} maxLength={100} /></label>
        <label>Category<select className="field" value={category_id} onChange={set('category_id')}>
          <option value="">All</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        <label>From<input type="date" className="field" value={date_from} onChange={set('date_from')} /></label>
        <label>To<input type="date" className="field" value={date_to} onChange={set('date_to')} /></label>
        <label>Sort by<select className="field" value={sort} onChange={set('sort')}>
          <option value="-date">Newest first</option><option value="date">Oldest first</option>
          <option value="-amount">Highest amount</option><option value="amount">Lowest amount</option>
        </select></label>
      </div>
      <div className="mt-3">
        <Resource state={state} isEmpty={(d) => d.total === 0}
          empty={filtered ? 'No records match these filters.' : empty}>
          {(data) => (
            <>
              <div className="overflow-x-auto rounded-2xl border border-black/5" tabIndex={0} role="region" aria-label={title}>
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="bg-mist"><tr>{columns.map(([h]) => <th key={h} scope="col" className="px-4 py-3">{h}</th>)}</tr></thead>
                  <tbody>{data.items.map((row) => (
                    <tr key={row.reference} className="border-t border-black/5">
                      {columns.map(([h, render]) => <td key={h} className="px-4 py-3">{render(row)}</td>)}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
            </>
          )}
        </Resource>
      </div>
    </section>
  )
}
