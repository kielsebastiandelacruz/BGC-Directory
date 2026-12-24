import { Link, useParams, useSearchParams } from 'react-router'
import { loadCompany, loadProducts, PRODUCTS_PER_PAGE, readPage } from '../lib/queries'
import ContactLinks from '../site/ContactLinks.jsx'
import Pager from '../site/Pager.jsx'
import Picture from '../site/Picture.jsx'
import ProductGrid from '../site/ProductGrid.jsx'
import SearchBar from '../site/SearchBar.jsx'
import Status from '../site/Status.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'
import NotFoundPage from './NotFoundPage.jsx'

function CompanyProducts({ companyId }) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const page = readPage(params)
  const { data, error, loading } = useData(
    loadProducts,
    new URLSearchParams({ company: companyId, q, page }).toString(),
  )

  return (
    <section className="company-products" aria-busy={loading}>
      <div className="section-title">
        <h2>Products</h2>
        <SearchBar
          key={q}
          label="Search this company's products"
          placeholder="Search products"
          value={q}
          onSearch={(text) => setParams(text ? { q: text } : {})}
        />
      </div>
      {!data && <Status error={error} />}
      {data?.products.length === 0 && (
        <p className="notice" role="status">
          {q ? `No product matches "${q}".` : 'This business has not listed any products yet.'}
        </p>
      )}
      {data?.products.length > 0 && <ProductGrid products={data.products} />}
      {data && <Pager page={page} pages={Math.ceil(data.total / PRODUCTS_PER_PAGE)} />}
    </section>
  )
}

function CompanyPage() {
  const { id } = useParams()
  const { data: company, error, loading } = useData(loadCompany, id)
  usePageTitle(company?.name ?? 'Business')

  if (error || company === undefined || loading) return <Status error={error} />
  if (company === null) return <NotFoundPage />

  return (
    <article>
      <header className="page-top">
        <div className="page-top-inner company-header">
          <Picture className="company-logo-large" src={company.logo_url} name={company.name} />
          <div>
            <h1>{company.name}</h1>
            {company.description && <p className="keep-lines">{company.description}</p>}
            <ContactLinks company={company} />
          </div>
        </div>
      </header>

      <div className="section">
        <dl className="details">
          {company.address && (
            <div>
              <dt>Address</dt>
              <dd>{company.address}</dd>
            </div>
          )}
          {company.office_hours && (
            <div>
              <dt>Office hours</dt>
              <dd>{company.office_hours}</dd>
            </div>
          )}
          {company.contact_number && (
            <div>
              <dt>Contact number</dt>
              <dd>{company.contact_number}</dd>
            </div>
          )}
          {company.email && (
            <div>
              <dt>Email</dt>
              <dd>{company.email}</dd>
            </div>
          )}
          {company.company_socials.length > 0 && (
            <div>
              <dt>Social media</dt>
              <dd className="chips">
                {company.company_socials.map((social) => (
                  <a key={social.id} href={social.url} target="_blank" rel="noreferrer">
                    {social.platform}
                  </a>
                ))}
              </dd>
            </div>
          )}
          {company.services.length > 0 && (
            <div>
              <dt>Services</dt>
              <dd className="chips">
                {company.services.map((service) => (
                  <Link key={service.id} to={`/services/${service.id}`}>
                    {service.name}
                  </Link>
                ))}
              </dd>
            </div>
          )}
          {company.projects && (
            <div className="wide">
              <dt>Projects</dt>
              <dd className="keep-lines">{company.projects}</dd>
            </div>
          )}
        </dl>

        <CompanyProducts companyId={id} />
      </div>
    </article>
  )
}

export default CompanyPage
