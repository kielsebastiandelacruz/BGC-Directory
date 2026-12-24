import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { SITE } from '../lib/site'
import { loadServices } from '../lib/queries'
import { useData } from './useData'

function SiteHeader() {
  const { pathname } = useLocation()
  const { data: services, error } = useData(loadServices)
  const [menuOpen, setMenuOpen] = useState(false) // phones only
  const [servicesOpen, setServicesOpen] = useState(false)
  const dropdownRef = useRef(null)
  const servicesButtonRef = useRef(null)

  // Close the Services list with the Escape key or a click outside it
  useEffect(() => {
    if (!servicesOpen) return

    function handleKey(event) {
      if (event.key !== 'Escape') return
      setServicesOpen(false)
      servicesButtonRef.current?.focus()
    }
    function handlePointer(event) {
      if (!dropdownRef.current?.contains(event.target)) setServicesOpen(false)
    }

    document.addEventListener('keydown', handleKey)
    document.addEventListener('pointerdown', handlePointer)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.removeEventListener('pointerdown', handlePointer)
    }
  }, [servicesOpen])

  function closeAll() {
    setMenuOpen(false)
    setServicesOpen(false)
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand" to="/" onClick={closeAll}>
          <img src={SITE.logo} alt="" width="44" height="44" />
          <span>{SITE.acronym} Directory</span>
        </Link>

        <button
          type="button"
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav id="site-nav" className={menuOpen ? 'site-nav open' : 'site-nav'} aria-label="Main">
          <NavLink to="/" end onClick={closeAll}>Home</NavLink>
          <NavLink to="/directory" onClick={closeAll}>Directory</NavLink>
          <div className="dropdown" ref={dropdownRef}>
            <button
              type="button"
              ref={servicesButtonRef}
              className={pathname.startsWith('/services') ? 'active' : undefined}
              aria-expanded={servicesOpen}
              aria-controls="services-list"
              onClick={() => setServicesOpen(!servicesOpen)}
            >
              Services <span className="caret" aria-hidden="true" />
            </button>
            {servicesOpen && (
              <ul id="services-list" className="dropdown-list">
                <li><NavLink to="/services" end onClick={closeAll}>All services</NavLink></li>
                {services?.map((service) => (
                  <li key={service.id}>
                    <NavLink to={`/services/${service.id}`} onClick={closeAll}>
                      {service.name}
                    </NavLink>
                  </li>
                ))}
                {error && <li className="dropdown-note">{error}</li>}
              </ul>
            )}
          </div>
          <NavLink to="/products" onClick={closeAll}>Products</NavLink>
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader
