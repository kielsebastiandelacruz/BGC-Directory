import { useEffect, useRef, useState } from 'react'
import { IMAGE_TYPES, MAX_PHOTOS, shrinkPhoto } from '../lib/images'

// Zero to five photos with previews. The first photo is the main one.
// photos = [{ url }] when already saved, or [{ url, file }] when new
function PhotosField({ photos, onChange, onPreparing }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const previews = useRef([]) // temporary addresses, released when the page closes

  useEffect(() => {
    const list = previews.current
    return () => list.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const free = MAX_PHOTOS - photos.length

  async function handleFiles(event) {
    const files = [...event.target.files]
    event.target.value = '' // lets the admin choose the same file again
    if (files.length === 0) return

    const problems = []
    if (files.length > free) {
      problems.push(`A product can have up to ${MAX_PHOTOS} photos. Only the first ${free} you chose were added.`)
    }
    setError('')
    setBusy(true)
    onPreparing(true)
    const added = []
    for (const file of files.slice(0, free)) {
      try {
        const small = await shrinkPhoto(file)
        const url = URL.createObjectURL(small)
        previews.current.push(url)
        added.push({ url, file: small })
      } catch (problem) {
        problems.push(problem.message)
      }
    }
    onChange((current) => [...current, ...added])
    setError(problems.join(' '))
    setBusy(false)
    onPreparing(false)
  }

  function makeMain(photo) {
    onChange((current) => [photo, ...current.filter((item) => item !== photo)])
  }

  function remove(photo) {
    setError('')
    onChange((current) => current.filter((item) => item !== photo))
  }

  return (
    <fieldset>
      <legend>Photos (optional)</legend>
      <small>
        Up to {MAX_PHOTOS} photos, JPG, PNG or WebP. Large photos are made smaller
        automatically. The main photo appears in the product list.
      </small>

      {photos.length > 0 && (
        <ul className="photo-list">
          {photos.map((photo, index) => (
            <li key={photo.url}>
              <img src={photo.url} alt={`Photo ${index + 1}`} />
              {index === 0 ? (
                <strong className="photo-main">Main photo</strong>
              ) : (
                <button
                  type="button"
                  className="button secondary"
                  aria-label={`Make photo ${index + 1} the main photo`}
                  onClick={() => makeMain(photo)}
                >
                  Make main
                </button>
              )}
              <button
                type="button"
                className="button danger"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => remove(photo)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {free > 0 ? (
        <label className="field">
          Add photos ({photos.length} of {MAX_PHOTOS})
          <input type="file" multiple accept={IMAGE_TYPES} disabled={busy} onChange={handleFiles} />
        </label>
      ) : (
        <p className="muted">This product has {MAX_PHOTOS} photos. Remove one to add another.</p>
      )}
      {busy && <p role="status">Preparing photos...</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </fieldset>
  )
}

export default PhotosField
