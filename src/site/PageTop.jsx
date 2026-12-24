// The dark green area at the top of a page: title, short text, and a search box
function PageTop({ title, text, children }) {
  return (
    <header className="page-top">
      <div className="page-top-inner">
        <div>
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
        {children}
      </div>
    </header>
  )
}

export default PageTop
