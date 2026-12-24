import { Link } from 'react-router'
import Picture from './Picture.jsx'

function CompanyList({ companies }) {
  return (
    <ul className="company-list">
      {companies.map((company) => (
        <li key={company.id}>
          <Link className="company-card" to={`/companies/${company.id}`}>
            <Picture className="company-logo" src={company.logo_url} name={company.name} />
            <span className="company-text">
              <strong>{company.name}</strong>
              {company.description && <span className="clamp">{company.description}</span>}
              {company.address && <span className="quiet">{company.address}</span>}
              {company.products?.[0].count > 0 && (
                <span className="quiet">
                  {company.products[0].count}{' '}
                  {company.products[0].count === 1 ? 'product' : 'products'}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default CompanyList
