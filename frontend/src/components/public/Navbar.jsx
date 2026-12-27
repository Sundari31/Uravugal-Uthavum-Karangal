import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { NAV_LINKS } from '../../constants/nav.js'
import Logo from '../common/Logo.jsx'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const linkClass = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm ${isActive ? 'font-semibold text-brand' : 'text-muted hover:text-brand'}`

  return (
    <header>
      <nav className="flex flex-wrap items-center justify-between gap-2 py-1" aria-label="Main">
        <Logo />
        <button type="button" className="rounded-lg p-2 xl:hidden" onClick={() => setOpen(!open)}
          aria-expanded={open} aria-controls="main-menu" aria-label="Menu">
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <ul id="main-menu" className={`${open ? 'block' : 'hidden'} w-full xl:flex xl:w-auto xl:items-center`}>
          {NAV_LINKS.map((l) => (
            <li key={l.to}><NavLink to={l.to} className={linkClass} onClick={close}>{l.label}</NavLink></li>
          ))}
          <li className="mt-2 xl:hidden">
            <Link to="/donate" onClick={close} className="btn-lime w-full">Donate Now</Link>
          </li>
        </ul>
        <Link to="/donate" className="btn-lime hidden xl:inline-flex">Donate Now</Link>
      </nav>
    </header>
  )
}
