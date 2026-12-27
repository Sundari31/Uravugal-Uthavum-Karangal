import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import { Resource } from '../../components/common/States.jsx'
import { useApi } from '../../hooks/useApi.js'
import { usePageMeta } from '../../hooks/usePageMeta.js'
import { getActivity } from '../../services/api.js'
import { formatDate, formatPaise } from '../../utils/money.js'

export default function ActivityDetails() {
  const { slug } = useParams()
  usePageMeta('Activity details')
  const state = useApi(useCallback(() => getActivity(slug), [slug]))
  return (
    <>
      <Link to="/activities" className="mb-3 inline-block text-sm underline">Back to activities</Link>
      <Resource state={state} skeleton="h-72">
        {(a) => <>
          <PageHeader title={a.title} text={`${a.category} · ${formatDate(a.activity_date)}${a.location ? ` · ${a.location}` : ''}`} />
          <p className="mt-6 whitespace-pre-line">{a.description}</p>
          <p className="mt-4">Total linked expenditure: <strong>{formatPaise(a.amount_utilized_paise)}</strong>
            {a.beneficiary_count != null && ` · ${a.beneficiary_count} verified beneficiaries`}</p>
          <h2 className="mt-8 text-xl font-bold">Related expenses</h2>
          <ul className="mt-3 space-y-2">
            {a.expenses.map((e) => <li key={e.reference} className="card flex justify-between gap-3 text-sm"><span>{e.title}</span><strong>{formatPaise(e.amount_paise)}</strong></li>)}
          </ul>
          {!a.expenses.length && <p className="mt-2 text-sm text-muted">No expense details have been published yet.</p>}
        </>}
      </Resource>
    </>
  )
}
