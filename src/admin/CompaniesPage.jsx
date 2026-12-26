import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/helpers'
import { deleteImages, productPhotos } from '../lib/images'
import { loadAll } from '../lib/loadAll'

function CompaniesPage() {
  const [companies, setCompanies] = useState(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('companies')
      .select('id, name, address, logo_url, products(count)')
      .order('name')
    if (loadError) setError(friendlyError(loadError))
    else setCompanies(data)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the data arrives
    load()
  }, [load])

  async function handleDelete(company) {
    const count = company.products[0].count
    const warning = count > 0 ? ` This also deletes its ${count} product(s).` : ''
    if (!window.confirm(`Delete "${company.name}"?${warning} This cannot be undone.`)) return

    setBusy(true)
    setError('')
    // Remember the product photos first, because the products disappear too
    let products
    try {
      products = await loadAll(() =>
        supabase
          .from('products')
          .select('image_url, extra_image_urls')
          .eq('company_id', company.id)
          .not('image_url', 'is', null)
          .order('id'),
      )
    } catch (loadError) {
      setError(friendlyError(loadError))
      setBusy(false)
      return
    }
    const { error: deleteError } = await supabase
      .from('companies')
      .delete()
      .eq('id', company.id)
    if (deleteError) {
      setError(friendlyError(deleteError))
    } else {
      await deleteImages([
        company.logo_url,
        ...products.flatMap(productPhotos),
      ])
      await load()
    }
    setBusy(false)
  }

  const shown = companies?.filter((company) =>
    company.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <>
      <div className="page-title">
        <h1>Companies</h1>
        <Link className="button" to="/admin/companies/new">Add company</Link>
      </div>

      <label className="field">
        Search companies
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>

      {error && <p className="error" role="alert">{error}</p>}
      {!companies && !error && <p>Loading...</p>}
      {shown?.length === 0 && (
        <p>{companies.length === 0 ? 'No companies yet.' : 'No company matches your search.'}</p>
      )}

      {shown?.length > 0 && (
        <ul className="card list">
          {shown.map((company) => (
            <li key={company.id} className="row">
              {company.logo_url && <img className="thumb" src={company.logo_url} alt="" />}
              <div className="grow">
                <strong>{company.name}</strong>
                <div className="muted">
                  {company.address ?? 'No address'} · {company.products[0].count} product(s)
                </div>
              </div>
              <Link
                className="button secondary"
                aria-label={`Edit ${company.name}`}
                to={`/admin/companies/${company.id}`}
              >
                Edit
              </Link>
              <button
                className="button danger"
                aria-label={`Delete ${company.name}`}
                disabled={busy}
                onClick={() => handleDelete(company)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default CompaniesPage
