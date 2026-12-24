import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  loadCategories,
  loadCompanies,
  loadProducts,
  PRODUCTS_PER_PAGE,
  readPage,
} from '../lib/queries'
import PageTop from '../site/PageTop.jsx'
import Pager from '../site/Pager.jsx'
import ProductGrid from '../site/ProductGrid.jsx'
import SearchBar from '../site/SearchBar.jsx'
import Status from '../site/Status.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'

// Products arrive sorted by company, so a new group starts when the company changes
function groupByCompany(products) {
  const groups = []
  for (const product of products) {
    const last = groups.at(-1)
    if (last?.id === product.company_id) last.products.push(product)
    else groups.push({ id: product.company_id, name: product.companies.name, products: [product] })
  }
  return groups
}

function CompanyFilter({ selected, onSelect }) {
  const { data: companies, error } = useData(loadCompanies)
  const [search, setSearch] = useState('')
  const text = search.trim().toLowerCase()
  const shown = companies?.filter((company) => company.name.toLowerCase().includes(text))

  return (
    <aside className="company-filter" aria-label="Filter by business">
      {/* Phones: a compact select */}
      <label className="phone-only">
        Business
        <select value={selected} onChange={(event) => onSelect(event.target.value)}>
          <option value="">All businesses</option>
          {companies?.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>
      </label>

      {/* Tablets and laptops: a list with its own search */}
      <div className="desktop-only">
        <h2>Businesses</h2>
        <input
          className="filter-input"
          type="search"
          aria-label="Search businesses"
          placeholder="Search businesses"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <ul>
          <li>
            <button type="button" aria-pressed={selected === ''} onClick={() => onSelect('')}>
              All businesses
            </button>
          </li>
          {shown?.map((company) => (
            <li key={company.id}>
              <button
                type="button"
                aria-pressed={selected === String(company.id)}
                onClick={() => onSelect(String(company.id))}
              >
                {company.name}
              </button>
            </li>
          ))}
        </ul>
        {shown?.length === 0 && text && <p className="quiet">No business matches.</p>}
      </div>
      {error && <p className="notice notice-error">{error}</p>}
    </aside>
  )
}

function ProductsPage() {
  usePageTitle('Products')
  // The filters live in the page address, so Back, refresh and sharing all work
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const company = params.get('company') ?? ''
  const category = params.get('category') ?? ''
  const page = readPage(params)

  const { data: categories } = useData(loadCategories)
  const { data, error, loading } = useData(loadProducts, params.toString())

  // Changes one filter, keeps the others and goes back to page 1
  function setFilter(name, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    next.delete('page')
    setParams(next)
  }

  const filtered = q || company || category

  return (
    <>
      <PageTop title="Products" text="Prices are set by each business and may change.">
        <SearchBar
          key={q}
          label="Search products"
          value={q}
          onSearch={(text) => setFilter('q', text)}
        />
      </PageTop>

      <div className="section products-layout">
        <CompanyFilter selected={company} onSelect={(value) => setFilter('company', value)} />

        <div className="products-results" aria-busy={loading}>
          <div className="results-bar">
            <p role="status">
              {data && `${data.total} ${data.total === 1 ? 'product' : 'products'}`}
              {data && q && ` matching "${q}"`}
            </p>
            <label>
              Category
              <select
                value={category}
                onChange={(event) => setFilter('category', event.target.value)}
              >
                <option value="">All categories</option>
                {categories?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!data && <Status error={error} />}
          {data?.products.length === 0 && (
            <p className="notice">
              {filtered || page > 1 ? (
                <>
                  No products found. <Link to="/products">Show all products</Link>
                </>
              ) : (
                'No products yet.'
              )}
            </p>
          )}
          {data &&
            groupByCompany(data.products).map((group) => (
              <section key={group.id} className="product-group">
                <h2>
                  <Link to={`/companies/${group.id}`}>{group.name}</Link>
                </h2>
                <ProductGrid products={group.products} />
              </section>
            ))}
          {data && <Pager page={page} pages={Math.ceil(data.total / PRODUCTS_PER_PAGE)} />}
        </div>
      </div>
    </>
  )
}

export default ProductsPage
