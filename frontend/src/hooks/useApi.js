import { useCallback, useEffect, useState } from 'react'

export function useApi(request) {
  const [state, setState] = useState({ data: null, error: false, loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setState({ data: null, error: false, loading: true })
    request()
      .then((data) => active && setState({ data, error: false, loading: false }))
      .catch(() => active && setState({ data: null, error: true, loading: false }))
    return () => { active = false }
  }, [request, attempt])

  return { ...state, retry: useCallback(() => setAttempt((n) => n + 1), []) }
}
