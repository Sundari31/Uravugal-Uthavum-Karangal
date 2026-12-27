import { HeartHandshake } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <HeartHandshake className="size-8 shrink-0 text-brand" aria-hidden="true" />
      <span className="leading-tight">
        <span className="block font-heading text-sm font-bold text-brand sm:text-base">Uravugal Uthavum Karangal</span>
        <span lang="ta" className="block text-xs text-muted">உறவுகள் உதவும் கரங்கள்</span>
      </span>
    </Link>
  )
}
