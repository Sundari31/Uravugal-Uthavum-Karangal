import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Loading } from '../components/common/States.jsx'
import PublicLayout from '../layouts/PublicLayout.jsx'
import Home from '../pages/public/Home.jsx'
import NotFound from '../pages/public/NotFound.jsx'

const AdminLayout = lazy(() => import('../layouts/AdminLayout.jsx'))
const Login = lazy(() => import('../pages/admin/Login.jsx'))
const Dashboard = lazy(() => import('../pages/admin/Dashboard.jsx'))
const About = lazy(() => import('../pages/public/About.jsx'))
const Activities = lazy(() => import('../pages/public/Activities.jsx'))
const ActivityDetails = lazy(() => import('../pages/public/ActivityDetails.jsx'))
const Contact = lazy(() => import('../pages/public/Contact.jsx'))
const Donate = lazy(() => import('../pages/public/Donate.jsx'))
const Legal = lazy(() => import('../pages/public/Legal.jsx'))
const Transparency = lazy(() => import('../pages/public/Transparency.jsx'))
const Reports = lazy(() => import('../pages/public/Reports.jsx'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loading className="m-4 h-96" />}>
    <Routes>
      <Route path="admin/login" element={<Login />} />
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="activities" element={<Activities />} />
        <Route path="activities/:slug" element={<ActivityDetails />} />
        <Route path="transparency" element={<Transparency />} />
        <Route path="reports" element={<Reports />} />
        <Route path="contact" element={<Contact />} />
        <Route path="donate" element={<Donate />} />
        <Route path="privacy" element={<Legal key="p" page="privacy" />} />
        <Route path="terms" element={<Legal key="t" page="terms" />} />
        <Route path="donation-policy" element={<Legal key="d" page="donation" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
