import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/helpers'

// One page used for both Categories and Services, since both are lists of names
function NameListPage({ table, title, singular, hint }) {
  const [items, setItems] = useState(null)
  const [newName, setNewName] = useState('')
  const [editing, setEditing] = useState(null) // { id, name }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from(table)
      .select('id, name')
      .order('name')
    if (loadError) setError(friendlyError(loadError))
    else setItems(data)
  }, [table])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the data arrives
    load()
  }, [load])

  // Runs one database change, then reloads the list. Returns true if it worked.
  async function run(request) {
    setBusy(true)
    setError('')
    const { error: runError } = await request
    if (runError) setError(friendlyError(runError))
    else await load()
    setBusy(false)
    return !runError
  }

  async function handleAdd(event) {
    event.preventDefault()
    const worked = await run(supabase.from(table).insert({ name: newName.trim() }))
    if (worked) setNewName('')
  }

  async function handleRename(event) {
    event.preventDefault()
    const worked = await run(
      supabase
        .from(table)
        .update({ name: editing.name.trim() })
        .eq('id', editing.id)
        .select()
        .single(),
    )
    if (worked) setEditing(null)
  }

  function handleDelete(item) {
    if (!window.confirm(`Delete the ${singular} "${item.name}"?`)) return
    run(supabase.from(table).delete().eq('id', item.id))
  }

  return (
    <>
      <h1>{title}</h1>
      <p className="muted">{hint}</p>

      <form className="card inline-form" onSubmit={handleAdd}>
        <label className="field">
          New {singular}
          <input
            required
            pattern=".*\S.*"
            title="Type a name"
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
          />
        </label>
        <button className="button" disabled={busy}>Add {singular}</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {!items && !error && <p>Loading...</p>}
      {items?.length === 0 && <p>Nothing here yet. Add the first {singular} above.</p>}

      {items?.length > 0 && (
        <ul className="card list">
          {items.map((item) => (
            <li key={item.id}>
              {editing?.id === item.id ? (
                <form className="row" onSubmit={handleRename}>
                  <input
                    aria-label={`New name for ${item.name}`}
                    required
                    pattern=".*\S.*"
                    title="Type a name"
                    autoFocus
                    value={editing.name}
                    onChange={(event) =>
                      setEditing({ ...editing, name: event.target.value })
                    }
                  />
                  <button className="button" disabled={busy}>Save</button>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="row">
                  <span className="grow">{item.name}</span>
                  <button
                    className="button secondary"
                    aria-label={`Rename ${item.name}`}
                    onClick={() => setEditing({ id: item.id, name: item.name })}
                  >
                    Rename
                  </button>
                  <button
                    className="button danger"
                    aria-label={`Delete ${item.name}`}
                    disabled={busy}
                    onClick={() => handleDelete(item)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default NameListPage
