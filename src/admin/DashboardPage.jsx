import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/helpers'

const TABLES = [
  { table: 'companies', label: 'Companies' },
  { table: 'products', label: 'Products' },
  { table: 'categories', label: 'Categories' },
  { table: 'services', label: 'Services' },
  { table: 'events', label: 'Events' },
]

function DashboardPage() {
  const [counts, setCounts] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCounts() {
      const results = await Promise.all(
        TABLES.map(({ table }) =>
          supabase.from(table).select('*', { count: 'exact' }).limit(1),
        ),
      )
      const failed = results.find((result) => result.error)
      if (failed) {
        setError(friendlyError(failed.error))
        return
      }
      setCounts(
        Object.fromEntries(
          TABLES.map(({ table }, index) => [table, results[index].count]),
        ),
      )
    }
    loadCounts()
  }, [])

  return (
    <>
      <h1>Dashboard</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="counts">
        {TABLES.map(({ table, label }) => (
          <Link key={table} to={`/admin/${table}`} className="card count">
            <span>{label}</span>
            <strong>{counts[table] ?? '–'}</strong>
          </Link>
        ))}
      </div>
      <h2>Add something new</h2>
      <div className="row">
        <Link className="button" to="/admin/companies/new">Add company</Link>
        <Link className="button" to="/admin/products/new">Add product</Link>
        <Link className="button" to="/admin/events/new">Add event</Link>
      </div>
      <p className="muted">
        First time? Add categories and services first, then companies, then products.
      </p>
    </>
  )
}

export default DashboardPage
