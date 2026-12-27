import { Link } from 'react-router-dom'
import { LEGAL_LINKS, NAV_LINKS } from '../../constants/nav.js'
import { INSTAGRAM_URL } from '../../constants/site.js'
import { useApi } from '../../hooks/useApi.js'
import { getOrganization } from '../../services/api.js'

function Links({ title, links }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-lime">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map((l) => <li key={l.to}><Link to={l.to} className="hover:underline">{l.label}</Link></li>)}
      </ul>
    </div>
  )
}

export default function Footer() {
  const { data: org } = useApi(getOrganization)
  const contact = [org?.address, org?.phone, org?.email].filter(Boolean)
  return (
    <footer className="mt-12 rounded-3xl bg-brand p-6 text-white sm:p-10">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-heading font-bold">Uravugal Uthavum Karangal</p>
          <p className="mt-2 text-sm text-white/80">Every contribution matters. Every expense counts.</p>
        </div>
        <Links title="Quick links" links={NAV_LINKS} />
        <Links title="Policies" links={LEGAL_LINKS} />
        <div className="text-sm">
          <h2 className="font-semibold text-lime">Contact</h2>
          {contact.length
            ? contact.map((line) => <p key={line} className="mt-3 break-words">{line}</p>)
            : <Link to="/contact" className="mt-3 block hover:underline">Send us a message</Link>}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="mt-3 block underline">Follow us on Instagram</a>
        </div>
      </div>
      <p className="mt-8 border-t border-white/20 pt-4 text-sm text-white/70">© {new Date().getFullYear()} Uravugal Uthavum Karangal</p>
    </footer>
  )
}
