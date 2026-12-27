import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Footer from '../components/public/Footer.jsx'
import Navbar from '../components/public/Navbar.jsx'

export default function PublicLayout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-white focus:p-3">Skip to content</a>
      <Navbar />
      <main id="content" className="mx-auto min-h-[60vh] max-w-6xl px-4 py-10"><Outlet /></main>
      <Footer />
    </>
  )
}
