import { Link } from 'react-router'
import { SITE } from '../lib/site'

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <strong>{SITE.acronym} Directory</strong>
          <p>{SITE.name}, Guiguinto, Bulacan</p>
        </div>
        <nav aria-label="Footer">
          <Link to="/">Home</Link>
          <Link to="/directory">Directory</Link>
          <Link to="/services">Services</Link>
          <Link to="/products">Products</Link>
        </nav>
        <p className="site-footer-note">
          This website is a directory only. To order or ask about a product, contact the
          business directly.
        </p>
      </div>
    </footer>
  )
}

export default SiteFooter
