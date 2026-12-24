import { Navigate, NavLink, Outlet } from 'react-router'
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
    <div className="admin">
      <header className="admin-header">
        <strong>BGC Directory Admin</strong>
        <nav aria-label="Admin">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <button className="button secondary" onClick={logOut}>Log out</button>
      </header>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout
