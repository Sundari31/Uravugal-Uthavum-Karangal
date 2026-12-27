import { Link } from 'react-router-dom'

export default function ComingSoon({ title }) {
  return (
    <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted">This page is being prepared.</p>
      <Link to="/" className="mt-6 inline-block text-brand underline">Return to Home</Link>
    </div>
  )
}
