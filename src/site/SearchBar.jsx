import { useState } from 'react'

// A search box with a button. onSearch receives the typed text.
// onType (optional) receives every change while typing.
// Give it key={value} so it follows the page address (Back button).
function SearchBar({ label, placeholder, value = '', onSearch, onType }) {
  const [text, setText] = useState(value)

  function handleSubmit(event) {
    event.preventDefault()
    onSearch(text.trim())
  }

  return (
    <form className="search-bar" role="search" onSubmit={handleSubmit}>
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder ?? label}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          onType?.(event.target.value)
        }}
      />
      <button type="submit" className="btn">Search</button>
    </form>
  )
}

export default SearchBar
