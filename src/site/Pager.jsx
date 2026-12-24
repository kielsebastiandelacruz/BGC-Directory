import { Link, useLocation } from 'react-router'

// Previous / Next links. They keep the other filters in the page address.
function Pager({ page, pages }) {
  const { pathname, search } = useLocation()
  if (pages <= 1) return null

  function addressOf(number) {
    const params = new URLSearchParams(search)
    params.set('page', number)
    return `${pathname}?${params}`
  }

  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 && <Link className="btn btn-light" to={addressOf(page - 1)}>Previous</Link>}
      <span>Page {page} of {pages}</span>
      {page < pages && <Link className="btn btn-light" to={addressOf(page + 1)}>Next</Link>}
    </nav>
  )
}

export default Pager
