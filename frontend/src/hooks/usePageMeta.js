import { useEffect } from 'react'

export function usePageMeta(title, description) {
  useEffect(() => {
    document.title = `${title} | Uravugal Uthavum Karangal`
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [title, description])
}
