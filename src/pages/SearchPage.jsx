import { Link, useSearchParams } from 'react-router'
import { searchEverything } from '../lib/queries'
import CompanyList from '../site/CompanyList.jsx'
import PageTop from '../site/PageTop.jsx'
import ProductGrid from '../site/ProductGrid.jsx'
import SearchBar from '../site/SearchBar.jsx'
import Status from '../site/Status.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'

const PRODUCTS_SHOWN = 8

function SearchPage() {
  usePageTitle('Search')
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const { data, error, loading } = useData(searchEverything, q)
  const nothing = data && data.companies.length + data.services.length + data.products.length === 0

  return (
    <>
      <PageTop title={q ? `Results for "${q}"` : 'Search'}>
        <SearchBar
          key={q}
          label="Search businesses, products and services"
          placeholder="Search"
          value={q}
          onSearch={(text) => setParams(text ? { q: text } : {})}
        />
      </PageTop>
      <section className="section" aria-busy={loading}>
        {!data && <Status error={error} />}
        {nothing && !loading && (
          <p className="notice" role="status">
            {q
              ? 'Nothing found. Check the spelling or try a shorter word.'
              : 'Type a business, product or service to search.'}
          </p>
        )}

        {data?.services.length > 0 && (
          <section className="result-group">
            <h2>Services</h2>
            <ul className="service-list">
              {data.services.map((service) => (
                <li key={service.id}>
                  <Link to={`/services/${service.id}`}>{service.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {data?.companies.length > 0 && (
          <section className="result-group">
            <h2>Businesses</h2>
            <CompanyList companies={data.companies} />
          </section>
        )}
        {data?.products.length > 0 && (
          <section className="result-group">
            <div className="section-title">
              <h2>Products</h2>
              {data.total > PRODUCTS_SHOWN && (
                <Link to={`/products?${new URLSearchParams({ q })}`}>
                  See all {data.total} products
                </Link>
              )}
            </div>
            <ProductGrid products={data.products.slice(0, PRODUCTS_SHOWN)} showCompany />
          </section>
        )}
      </section>
    </>
  )
}

export default SearchPage
