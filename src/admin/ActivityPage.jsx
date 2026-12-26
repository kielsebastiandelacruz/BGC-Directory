import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/helpers'
import ActivityList from './ActivityList.jsx'

const PAGE_SIZE = 20
const TYPES = [
  { value: 'company', label: 'Companies' },
  { value: 'product', label: 'Products' },
  { value: 'category', label: 'Categories' },
  { value: 'service', label: 'Services' },
  { value: 'event', label: 'Events' },
]

// What each admin added, changed, deleted or imported, newest first.
// The database records these by itself, see supabase/migrations/003_admin_activity.sql
function ActivityPage() {
  const { email } = useOutletContext()
  // The filters and page are kept in the address, like on the Products page
  const [params, setParams] = useSearchParams()
  const who = params.get('who') ?? ''
  const type = params.get('type') ?? ''
  const page = Math.max(0, (parseInt(params.get('page'), 10) || 1) - 1) // the first page is 0

  const [result, setResult] = useState(null) // { items, total }
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false

    async function load() {
      let query = supabase
        .from('admin_activity')
        .select('*', { count: 'exact' })
        .order('id', { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
      if (who === 'me') query = query.eq('admin_email', email)
      if (who === 'others') query = query.neq('admin_email', email)
      if (type) query = query.eq('item_type', type)

      const { data, count, error: loadError } = await query
      if (ignore) return
      if (loadError) {
        setError(friendlyError(loadError))
      } else {
        setError('')
        setResult({ items: data, total: count })
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [who, type, page, email])

  // Changes one filter and returns to page 1, unless the page itself is changed
  function change(name, value) {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next, { replace: true })
  }

  const pages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1

  return (
    <>
      <h1>Activity</h1>
      <p className="muted">
        What each admin added, changed or deleted. This list is recorded automatically and
        cannot be edited.
      </p>

      <div className="card inline-form">
        <label className="field">
          Admin
          <select value={who} onChange={(event) => change('who', event.target.value)}>
            <option value="">Everyone</option>
            <option value="me">Only me</option>
            <option value="others">Other admins</option>
          </select>
        </label>
        <label className="field">
          Show
          <select value={type} onChange={(event) => change('type', event.target.value)}>
            <option value="">Everything</option>
            {TYPES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!result && !error && <p>Loading...</p>}
      {result?.total === 0 && (
        <p>{who || type ? 'Nothing matches these filters.' : 'Nothing recorded yet.'}</p>
      )}
      {result?.items.length > 0 && <ActivityList items={result.items} />}

      {pages > 1 && (
        <div className="row">
          <button
            className="button secondary"
            disabled={page === 0}
            onClick={() => change('page', page)}
          >
            Previous
          </button>
          <span>Page {page + 1} of {pages}</span>
          <button
            className="button secondary"
            disabled={page + 1 >= pages}
            onClick={() => change('page', page + 2)}
          >
            Next
          </button>
        </div>
      )}
    </>
  )
}

export default ActivityPage
