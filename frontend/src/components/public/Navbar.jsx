import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { NAV_LINKS } from '../../constants/nav.js'
import Logo from '../common/Logo.jsx'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const linkClass = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm ${isActive ? 'font-semibold text-brand' : 'text-ink hover:text-brand'}`

  return (
    <header className="sticky top-0 z-10 border-b border-black/5 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3" aria-label="Main">
        <Logo />
        <button type="button" className="rounded-lg p-2 xl:hidden" onClick={() => setOpen(!open)}
          aria-expanded={open} aria-controls="main-menu" aria-label="Menu">
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <ul id="main-menu" className={`${open ? 'block' : 'hidden'} w-full xl:flex xl:w-auto xl:items-center`}>
          {NAV_LINKS.map((l) => (
            <li key={l.to}><NavLink to={l.to} className={linkClass} onClick={close}>{l.label}</NavLink></li>
          ))}
          <li className="mt-2 xl:ml-3 xl:mt-0">
            <Link to="/donate" onClick={close} className="block rounded-full bg-gold px-5 py-2 text-center text-sm font-semibold text-ink hover:brightness-95">
              Donate Now
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  )
}
