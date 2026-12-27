export function Loading({ className = 'h-32' }) {
  return <div role="status" aria-label="Loading" className={`animate-pulse rounded-2xl bg-black/5 ${className}`} />
}

export function ErrorState({ retry, message = 'We could not load this information.' }) {
  return (
    <div role="alert" className="card">
      <p>{message}</p>
      <button type="button" onClick={retry} className="btn-dark mt-3">Try again</button>
    </div>
  )
}

export function Empty({ children }) {
  return <p className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm text-muted">{children}</p>
}

/** One place for the loading, error and empty handling of an API request. */
export function Resource({ state, isEmpty, empty, skeleton, children }) {
  if (state.loading) return <Loading className={skeleton} />
  if (state.error) return <ErrorState retry={state.retry} />
  if (isEmpty?.(state.data)) return <Empty>{empty}</Empty>
  return children(state.data)
}
