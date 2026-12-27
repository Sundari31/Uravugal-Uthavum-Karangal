import { Link } from 'react-router-dom'
import { LEGAL_LINKS, NAV_LINKS } from '../../constants/nav.js'

function Links({ title, links }) {
  return (
    <div>
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map((l) => <li key={l.to}><Link to={l.to} className="hover:underline">{l.label}</Link></li>)}
      </ul>
    </div>
  )
}

export default function Footer() {
  return (
    <footer className="mt-16 bg-brand text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="font-heading font-bold">Uravugal Uthavum Karangal</p>
          <p className="mt-2 text-sm">Every contribution matters. Every expense counts.</p>
        </div>
        <Links title="Quick links" links={NAV_LINKS} />
        <Links title="Policies" links={LEGAL_LINKS} />
      </div>
      <p className="border-t border-white/20 px-4 py-4 text-center text-sm">
        © {new Date().getFullYear()} Uravugal Uthavum Karangal
      </p>
    </footer>
  )
}
