export default function Pagination({ page, pageSize, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages === 1) return null
  const button = 'rounded-full border border-black/15 bg-white px-4 py-2 disabled:opacity-40'
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-3 text-sm">
      <button type="button" className={button} disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button type="button" className={button} disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  )
}
