import { Link } from 'react-router'

function NotFoundPage() {
  return (
    <main className="simple-page">
      <h1>Page not found</h1>
      <p>
        This address does not exist. <Link to="/">Go to the home page</Link>
      </p>
    </main>
  )
}

export default NotFoundPage
