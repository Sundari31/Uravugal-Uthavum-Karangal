import { useEffect } from 'react'

export function useNoIndex() {
  useEffect(() => {
    const tag = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex, nofollow' })
    document.head.append(tag)
    return () => tag.remove()
  }, [])
}
