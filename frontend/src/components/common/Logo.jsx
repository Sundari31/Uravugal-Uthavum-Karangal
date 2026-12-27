import { HeartHandshake } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-lime">
        <HeartHandshake className="size-6" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block font-heading text-sm font-bold text-brand">Uravugal Uthavum Karangal</span>
        <span lang="ta" className="block text-xs text-muted">உறவுகள் உதவும் கரங்கள்</span>
      </span>
    </Link>
  )
}
