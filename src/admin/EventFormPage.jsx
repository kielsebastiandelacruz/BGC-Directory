import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError, textOrNull } from '../lib/helpers'
import { saveWithImage } from '../lib/images'
import ImageField from './ImageField.jsx'

function EventFormPage() {
  const { id } = useParams() // empty when adding a new event
  const navigate = useNavigate()

  const [form, setForm] = useState({ title: '', description: '', event_date: '' })
  const [image, setImage] = useState({ savedUrl: null, file: null, removed: false })
  const [loaded, setLoaded] = useState(!id)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    async function load() {
      const { data, error: loadError } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .single()
      if (loadError) {
        setError(friendlyError(loadError))
        return
      }
      setForm({
        title: data.title,
        description: data.description ?? '',
        event_date: data.event_date ?? '',
      })
      setImage({ savedUrl: data.image_url, file: null, removed: false })
      setLoaded(true)
    }
    load()
  }, [id])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function saveEvent(imageUrl) {
    const values = {
      title: form.title.trim(),
      description: textOrNull(form.description),
      event_date: textOrNull(form.event_date),
      image_url: imageUrl,
    }
    const table = supabase.from('events')
    const request = id ? table.update(values).eq('id', id) : table.insert(values)
    const { error: saveError } = await request.select('id').single()
    if (saveError) throw saveError
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await saveWithImage({ folder: 'events', image, save: saveEvent })
      navigate('/admin/events')
    } catch (saveError) {
      setError(friendlyError(saveError))
      setBusy(false)
    }
  }

  if (!loaded) {
    return error ? <p className="error" role="alert">{error}</p> : <p>Loading...</p>
  }

  return (
    <>
      <h1>{id ? 'Edit event' : 'Add event'}</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <label className="field">
          Event title (required)
          <input
            name="title"
            required
            pattern=".*\S.*"
            title="Type the event title"
            value={form.title}
            onChange={handleChange}
          />
        </label>
        <label className="field">
          Date (optional)
          <input name="event_date" type="date" value={form.event_date} onChange={handleChange} />
        </label>
        <label className="field">
          Description (optional)
          <textarea name="description" rows="4" value={form.description} onChange={handleChange} />
        </label>
        <ImageField label="Event image" value={image} onChange={setImage} />

        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="button" disabled={busy}>
            {busy ? 'Saving...' : 'Save event'}
          </button>
          <Link className="button secondary" to="/admin/events">Cancel</Link>
        </div>
      </form>
    </>
  )
}

export default EventFormPage
