import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/helpers'
import { deleteImages } from '../lib/images'

function EventsPage() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('events')
      .select('id, title, event_date, image_url')
      .order('event_date', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false })
    if (loadError) setError(friendlyError(loadError))
    else setEvents(data)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the data arrives
    load()
  }, [load])

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return
    setBusy(true)
    setError('')
    const { error: deleteError } = await supabase.from('events').delete().eq('id', item.id)
    if (deleteError) {
      setError(friendlyError(deleteError))
    } else {
      await deleteImages([item.image_url])
      await load()
    }
    setBusy(false)
  }

  return (
    <>
      <div className="page-title">
        <h1>Featured events</h1>
        <Link className="button" to="/admin/events/new">Add event</Link>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!events && !error && <p>Loading...</p>}
      {events?.length === 0 && <p>No events yet.</p>}

      {events?.length > 0 && (
        <ul className="card list">
          {events.map((item) => (
            <li key={item.id} className="row">
              {item.image_url && <img className="thumb" src={item.image_url} alt="" />}
              <div className="grow">
                <strong>{item.title}</strong>
                <div className="muted">
                  {item.event_date
                    ? new Date(`${item.event_date}T00:00:00`).toLocaleDateString('en-PH', {
                        dateStyle: 'long',
                      })
                    : 'No date'}
                </div>
              </div>
              <Link
                className="button secondary"
                aria-label={`Edit ${item.title}`}
                to={`/admin/events/${item.id}`}
              >
                Edit
              </Link>
              <button
                className="button danger"
                aria-label={`Delete ${item.title}`}
                disabled={busy}
                onClick={() => handleDelete(item)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default EventsPage
