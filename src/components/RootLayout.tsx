import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { SiteHeader } from './SiteHeader'
import { profile } from '../content/content'
import { Footer } from './Footer'

export function RootLayout() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = pathname.startsWith('/cv') ? 'CV · ' + profile.name : profile.name
  }, [pathname])
  return (
    <div className="mt-page" id="top">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {pathname !== '/' && <SiteHeader />}
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  )
}
