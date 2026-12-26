import { Link, Navigate, NavLink, Outlet } from 'react-router'
import { SITE } from '../lib/site'
import { supabase } from '../lib/supabase'
import { useAdminSession } from './useAdminSession'
import './admin.css'

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/companies', label: 'Companies' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/services', label: 'Services' },
  { to: '/admin/events', label: 'Events' },
  { to: '/admin/activity', label: 'Activity' },
]

// 'local' logs out this device only and also works with no internet
function logOut() {
  supabase.auth.signOut({ scope: 'local' })
}

function AdminLayout() {
  const { status, email } = useAdminSession()

  if (status === 'loading') {
    return <p className="admin login">Loading...</p>
  }
  if (status === 'signedOut') {
    return <Navigate to="/admin/login" replace />
  }
  if (status !== 'admin') {
    return (
      <main className="admin login">
        <div className="card form">
          <h1>{status === 'notAdmin' ? 'Not an admin' : 'Something went wrong'}</h1>
          <p>
            {status === 'notAdmin'
              ? `${email} is not in the list of admins.`
              : 'Could not check your account. Check your internet, then refresh the page.'}
          </p>
          <button className="button" onClick={logOut}>Log out</button>
        </div>
      </main>
    )
  }

  return (
    <div className="admin admin-shell">
      <header className="admin-header">
        <div className="admin-brand">
          <img src={SITE.logo} alt="" width="40" height="40" />
          <strong>{SITE.acronym} Admin</strong>
        </div>
        <nav aria-label="Admin">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-account">
          <span className="admin-email">{email}</span>
          <Link to="/">View website</Link>
          <button className="button" onClick={logOut}>Log out</button>
        </div>
      </header>
      <main className="admin-main">
        <Outlet context={{ email }} />
      </main>
    </div>
  )
}

export default AdminLayout
