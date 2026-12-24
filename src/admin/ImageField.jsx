import { useEffect, useMemo, useRef, useState } from 'react'
import { checkImage, IMAGE_TYPES } from '../lib/images'

// Optional image picker with a preview.
// value = { savedUrl, file, removed }
function ImageField({ label, value, onChange }) {
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  const fileUrl = useMemo(
    () => (value.file ? URL.createObjectURL(value.file) : null),
    [value.file],
  )
  useEffect(() => {
    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl)
    }
  }, [fileUrl])

  const preview = fileUrl ?? (value.removed ? null : value.savedUrl)

  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    const problem = checkImage(file)
    setError(problem ?? '')
    if (problem) event.target.value = ''
    else onChange({ ...value, file, removed: false })
  }

  function handleRemove() {
    inputRef.current.value = ''
    setError('')
    onChange({ ...value, file: null, removed: true })
  }

  return (
    <div className="field">
      <label className="field">
        {label} (optional)
        <input ref={inputRef} type="file" accept={IMAGE_TYPES} onChange={handleFile} />
      </label>
      <small className="muted">JPG, PNG or WebP, up to 2 MB</small>
      {error && <p className="error" role="alert">{error}</p>}
      {preview && (
        <div className="row">
          <img className="preview" src={preview} alt="Preview" />
          <button type="button" className="button secondary" onClick={handleRemove}>
            Remove image
          </button>
        </div>
      )}
    </div>
  )
}

export default ImageField
