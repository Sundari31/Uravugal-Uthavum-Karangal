import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Loading } from '../components/common/States.jsx'
import Footer from '../components/public/Footer.jsx'
import Navbar from '../components/public/Navbar.jsx'

export default function PublicLayout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="mx-auto max-w-7xl p-2 sm:p-4">
      <div className="rounded-[2rem] bg-white p-3 shadow-sm sm:p-5">
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-white focus:p-3">Skip to content</a>
        <Navbar />
        <main id="content" className="mt-3 min-h-[60vh]">
          <Suspense fallback={<Loading className="h-96" />}><Outlet /></Suspense>
        </main>
        <Footer />
      </div>
    </div>
  )
}
