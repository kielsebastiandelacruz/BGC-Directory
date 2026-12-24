// Shows "Loading..." or an error while a page has no data yet
function Status({ error }) {
  if (error) return <p className="notice notice-error" role="alert">{error}</p>
  return <p className="notice" role="status">Loading...</p>
}

export default Status
