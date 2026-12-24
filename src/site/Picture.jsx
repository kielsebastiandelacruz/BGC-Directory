// An image, or the first letter of the name when there is no image
function Picture({ src, name, className }) {
  if (src) return <img className={`picture ${className}`} src={src} alt="" loading="lazy" />
  return (
    <span className={`picture picture-empty ${className}`} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

export default Picture
