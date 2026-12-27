import { Link } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader.jsx'
import { Empty } from '../../components/common/States.jsx'
import { usePageMeta } from '../../hooks/usePageMeta.js'

export default function Reports() {
  usePageMeta('Financial Reports')
  return (
    <>
      <PageHeader title="Financial" accent="Reports" />
      <div className="mt-6"><Empty>No reports have been published yet. <Link to="/transparency" className="underline">See current figures</Link>.</Empty></div>
    </>
  )
}
