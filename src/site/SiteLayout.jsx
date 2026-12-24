import { useEffect } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import SiteFooter from './SiteFooter.jsx'
import SiteHeader from './SiteHeader.jsx'
import './site.css'

// The header and footer around every customer page
function SiteLayout() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  // Start new pages at the top. The Back button ('POP') keeps its place.
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return (
    <div className="site">
      <a className="skip-link" href="#content">Skip to content</a>
      {/* The key closes any open menu when the page changes */}
      <SiteHeader key={pathname} />
      <main id="content" className="site-main" tabIndex="-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}

export default SiteLayout
