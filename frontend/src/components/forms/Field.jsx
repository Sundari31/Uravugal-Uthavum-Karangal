export default function Field({ label, error, children }) {
  return (
    <label className="block text-sm font-medium">
      {label}{children}
      {error && <span role="alert" className="mt-1 block text-xs text-danger">{error.message}</span>}
    </label>
  )
}
