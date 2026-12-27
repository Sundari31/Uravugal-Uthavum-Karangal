import { Route, Routes } from 'react-router-dom'
import { LEGAL_LINKS, NAV_LINKS } from '../constants/nav.js'
import PublicLayout from '../layouts/PublicLayout.jsx'
import ComingSoon from '../pages/public/ComingSoon.jsx'
import Home from '../pages/public/Home.jsx'
import NotFound from '../pages/public/NotFound.jsx'

const pending = [...NAV_LINKS.slice(1), ...LEGAL_LINKS, { to: '/donate', label: 'Donate' }]

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        {pending.map((p) => <Route key={p.to} path={p.to} element={<ComingSoon title={p.label} />} />)}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
