import { BarChart3, FileText, FolderOpen, HandCoins, LayoutDashboard, LogOut, Mail, Menu, Receipt, ScrollText, Settings, Tags, X, HeartHandshake } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { Navigate, NavLink, Outlet } from 'react-router-dom'
import { ErrorState, Loading } from '../components/common/States.jsx'
import { useNoIndex } from '../hooks/useNoIndex.js'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useAuth } from '../store/auth.js'

// Sections without a route yet are listed as "Soon" and cannot be clicked.
const NAV = [
  ['Dashboard', LayoutDashboard, '/admin'], ['Donations', HandCoins], ['Expenses', Receipt], ['Categories', Tags],
  ['Welfare Activities', HeartHandshake], ['Documents', FolderOpen], ['Financial Reports', BarChart3],
  ['Contact Enquiries', Mail], ['Organization Settings', Settings], ['Audit Logs', ScrollText],
]

export default function AdminLayout() {
  usePageMeta('Admin')
  useNoIndex()
  const { admin, status, check, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => { check() }, [check])

  if (status === 'out') return <Navigate to="/admin/login" replace />
  if (status === 'error') return <div className="p-4"><ErrorState retry={check} message="Could not reach the server." /></div>
  if (status !== 'in') return <Loading className="m-4 h-96" />

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="bg-brand p-4 text-white lg:min-h-screen">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-heading font-bold"><FileText className="size-5 text-lime" aria-hidden="true" />UUK Admin</p>
          <button type="button" className="p-2 lg:hidden" aria-label="Menu" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        <nav id="admin-menu" aria-label="Admin" className={`${open ? 'block' : 'hidden'} mt-4 lg:block`}>
          <ul className="space-y-1 text-sm">
            {NAV.map(([label, Icon, to]) => (
              <li key={label}>
                {to
                  ? <NavLink to={to} end onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 ${isActive ? 'bg-lime font-semibold text-brand' : 'hover:bg-white/10'}`}><Icon className="size-4" aria-hidden="true" />{label}</NavLink>
                  : <span className="flex items-center gap-3 px-3 py-2 text-white/50"><Icon className="size-4" aria-hidden="true" />{label}<span className="ml-auto text-xs">Soon</span></span>}
              </li>
            ))}
            <li>
              <button type="button" onClick={() => logout().catch(() => setFailed(true))} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 hover:bg-white/10">
                <LogOut className="size-4" aria-hidden="true" />Logout
              </button>
              {failed && <p role="alert" className="px-3 text-xs text-lime">Logout failed. You are still signed in; try again.</p>}
            </li>
          </ul>
        </nav>
      </aside>
      <div className="min-w-0 p-4 sm:p-6">
        <p className="text-right text-sm text-muted">Signed in as <strong>{admin.full_name}</strong></p>
        <main><Suspense fallback={<Loading className="h-96" />}><Outlet /></Suspense></main>
      </div>
    </div>
  )
}
