import { useState } from 'react'
import Picture from './Picture.jsx'

// The large product photo, with small ones to click when there are several
function PhotoGallery({ photos, name }) {
  const [selected, setSelected] = useState(0)

  return (
    <div className="gallery">
      <Picture className="product-photo-large" src={photos[selected]} name={name} />
      {photos.length > 1 && (
        <ul className="gallery-photos">
          {photos.map((url, index) => (
            <li key={url}>
              <button
                type="button"
                aria-label={`Show photo ${index + 1} of ${photos.length}`}
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
              >
                <img src={url} alt="" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PhotoGallery
