import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { formatPrice, friendlyError } from '../lib/helpers'
import { deleteImages } from '../lib/images'

const PAGE_SIZE = 20

function ProductsPage() {
  const [companies, setCompanies] = useState([])
  const [search, setSearch] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [page, setPage] = useState(0)
  const [reload, setReload] = useState(0) // add 1 to load the list again
  const [result, setResult] = useState(null) // { products, total }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    async function loadCompanies() {
      const { data, error: loadError } = await supabase
        .from('companies')
        .select('id, name')
        .order('name')
      if (loadError) setError(friendlyError(loadError))
      else setCompanies(data)
    }
    loadCompanies()
  }, [])

  useEffect(() => {
    let ignore = false

    async function loadProducts() {
      let query = supabase
        .from('products')
        .select('id, name, price, price_unit, image_url, companies(name), categories(name)', {
          count: 'exact',
        })
        .order('name')
        .order('id')
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
      if (search.trim()) query = query.ilike('name', `%${search.trim()}%`)
      if (companyId) query = query.eq('company_id', companyId)

      const { data, count, error: loadError } = await query
      if (ignore) return
      if (loadError) {
        setError(friendlyError(loadError))
      } else {
        setError('')
        setResult({ products: data, total: count })
      }
    }

    // Wait until the admin stops typing before searching
    const timer = setTimeout(loadProducts, 250)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [search, companyId, page, reload])

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    setBusy(true)
    const { error: deleteError } = await supabase
      .from('products')
      .delete()
      .eq('id', product.id)
    if (deleteError) {
      setError(friendlyError(deleteError))
    } else {
      await deleteImages([product.image_url])
      // Go back one page when the last product on this page was deleted
      if (result.products.length === 1 && page > 0) setPage(page - 1)
      setReload((value) => value + 1)
    }
    setBusy(false)
  }

  const pages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1

  return (
    <>
      <div className="page-title">
        <h1>Products</h1>
        <Link className="button" to="/admin/products/new">Add product</Link>
      </div>

      <div className="two-columns">
        <label className="field">
          Search products
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
          />
        </label>
        <label className="field">
          Company
          <select
            value={companyId}
            onChange={(event) => {
              setCompanyId(event.target.value)
              setPage(0)
            }}
          >
            <option value="">All companies</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>{company.name}</option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!result && !error && <p>Loading...</p>}
      {result?.total === 0 && (
        <p>{search || companyId ? 'No product matches your search.' : 'No products yet.'}</p>
      )}

      {result?.products.length > 0 && (
        <ul className="card list">
          {result.products.map((product) => (
            <li key={product.id} className="row">
              {product.image_url && <img className="thumb" src={product.image_url} alt="" />}
              <div className="grow">
                <strong>{product.name}</strong>
                <div className="muted">
                  {product.companies.name} · {product.categories.name} ·{' '}
                  {formatPrice(product.price, product.price_unit)}
                </div>
              </div>
              <Link
                className="button secondary"
                aria-label={`Edit ${product.name}`}
                to={`/admin/products/${product.id}`}
              >
                Edit
              </Link>
              <button
                className="button danger"
                aria-label={`Delete ${product.name}`}
                disabled={busy}
                onClick={() => handleDelete(product)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <div className="row">
          <button
            className="button secondary"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span>Page {page + 1} of {pages}</span>
          <button
            className="button secondary"
            disabled={page + 1 >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  )
}

export default ProductsPage
