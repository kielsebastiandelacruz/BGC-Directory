import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { formatPrice, friendlyError } from '../lib/helpers'
import { deleteImages, productPhotos } from '../lib/images'

const PAGE_SIZE = 20

function photoCount(product) {
  const count = productPhotos(product).length
  if (count === 0) return 'No photos yet'
  return count === 1 ? '1 photo' : `${count} photos`
}

function ProductsPage() {
  const [companies, setCompanies] = useState([])
  // The search, filters and page are kept in the address, so they are still there
  // after editing a product
  const [params, setParams] = useSearchParams()
  const companyId = /^\d{1,15}$/.test(params.get('company') ?? '') ? params.get('company') : ''
  const noPhotos = params.get('photos') === 'none'
  const page = Math.max(0, (parseInt(params.get('page'), 10) || 1) - 1) // the first page is 0

  // The search box has its own state, so no letter is lost when typing fast.
  // It is filled again only when a link opens this page, not while typing.
  const [search, setSearch] = useState(params.get('q') ?? '')
  const { key } = useLocation()
  const [openedKey, setOpenedKey] = useState(key)
  if (useNavigationType() === 'PUSH' && key !== openedKey) {
    setOpenedKey(key)
    setSearch(params.get('q') ?? '')
  }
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

  // Changes one filter and returns to page 1, unless the page itself is changed
  const change = useCallback(
    (name, value) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('page')
          if (value) next.set(name, value)
          else next.delete(name)
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  useEffect(() => {
    let ignore = false

    async function loadProducts() {
      let query = supabase
        .from('products')
        .select(
          'id, name, price, price_unit, image_url, extra_image_urls, companies(name), categories(name)',
          { count: 'exact' },
        )
        .order('name')
        .order('id')
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
      if (search.trim()) query = query.ilike('name', `%${search.trim()}%`)
      if (companyId) query = query.eq('company_id', companyId)
      if (noPhotos) query = query.is('image_url', null)

      const { data, count, error: loadError } = await query
      if (ignore) return
      // This page became empty, for example after its last product got a photo
      if (page > 0 && (loadError?.code === 'PGRST103' || data?.length === 0)) {
        change('page', '')
      } else if (loadError) {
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
  }, [search, companyId, noPhotos, page, reload, change])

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
      await deleteImages(productPhotos(product))
      setReload((value) => value + 1)
    }
    setBusy(false)
  }

  const from = params.size > 0 ? `?${params}` : ''
  const pages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1

  return (
    <>
      <div className="page-title">
        <h1>Products</h1>
        <div className="row">
          <Link
            className="button secondary"
            to={`/admin/products/import${companyId ? `?company=${companyId}` : ''}`}
          >
            Import from Excel
          </Link>
          <Link className="button" to="/admin/products/new" state={{ from }}>Add product</Link>
        </div>
      </div>

      <div className="two-columns">
        <label className="field">
          Search products
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              change('q', event.target.value)
            }}
          />
        </label>
        <label className="field">
          Company
          <select
            value={companyId}
            onChange={(event) => change('company', event.target.value)}
          >
            <option value="">All companies</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>{company.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Photos
          <select
            value={noPhotos ? 'none' : ''}
            onChange={(event) => change('photos', event.target.value)}
          >
            <option value="">All products</option>
            <option value="none">No photos yet</option>
          </select>
        </label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!result && !error && <p>Loading...</p>}
      {result?.total === 0 && (
        <p>
          {search || companyId || noPhotos
            ? 'No product matches your search.'
            : 'No products yet.'}
        </p>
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
                  {formatPrice(product.price, product.price_unit)} · {photoCount(product)}
                </div>
              </div>
              <Link
                className="button secondary"
                aria-label={`Edit ${product.name}`}
                to={`/admin/products/${product.id}`}
                state={{ from }}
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
            onClick={() => change('page', page)}
          >
            Previous
          </button>
          <span>Page {page + 1} of {pages}</span>
          <button
            className="button secondary"
            disabled={page + 1 >= pages}
            onClick={() => change('page', page + 2)}
          >
            Next
          </button>
        </div>
      )}
    </>
  )
}

export default ProductsPage
