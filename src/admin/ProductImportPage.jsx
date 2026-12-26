import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { formatPrice, friendlyError } from '../lib/helpers'
import { loadAll } from '../lib/loadAll'
import { checkRows } from '../lib/productImport'
import { supabase } from '../lib/supabase'

const LABELS = { ready: 'Ready', skip: 'Skipped', error: 'Fix this' }

function products(count) {
  return count === 1 ? '1 product' : `${count} products`
}

// Adds many products to one company from an Excel file
function ProductImportPage() {
  const [params] = useSearchParams()
  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [companyId, setCompanyId] = useState(params.get('company') ?? '')
  const [fileName, setFileName] = useState('')
  const [items, setItems] = useState(null) // the checked rows
  const [added, setAdded] = useState(null) // how many products were saved
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('') // '', 'template', 'reading' or 'saving'

  useEffect(() => {
    async function load() {
      const [companiesResult, categoriesResult] = await Promise.all([
        supabase.from('companies').select('id, name').order('name'),
        supabase.from('categories').select('id, name').order('name'),
      ])
      const loadError = companiesResult.error ?? categoriesResult.error
      if (loadError) {
        setError(friendlyError(loadError))
        return
      }
      setCompanies(companiesResult.data)
      setCategories(categoriesResult.data)
      setLoaded(true)
    }
    load()
  }, [])

  const company = companies.find((item) => String(item.id) === companyId)

  function startOver() {
    setItems(null)
    setAdded(null)
    setFileName('')
    setError('')
  }

  async function handleTemplate() {
    setBusy('template')
    setError('')
    try {
      const { downloadTemplate } = await import('../lib/excel')
      await downloadTemplate(categories)
    } catch (templateError) {
      setError(friendlyError(templateError))
    }
    setBusy('')
  }

  async function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = '' // lets the admin choose the same file again after fixing it
    if (!file) return
    startOver()
    setBusy('reading')
    try {
      const { readProductSheet } = await import('../lib/excel')
      const sheet = await readProductSheet(file)
      const existing = await loadAll(() =>
        supabase.from('products').select('name').eq('company_id', company.id).order('id'),
      )
      setItems(checkRows(sheet, categories, existing.map((product) => product.name)))
      setFileName(file.name)
    } catch (fileError) {
      setError(friendlyError(fileError))
    }
    setBusy('')
  }

  async function handleImport() {
    setBusy('saving')
    setError('')
    const rows = items
      .filter((item) => item.status === 'ready')
      .map((item) => ({ ...item.values, company_id: company.id }))
    // One request: either every product is saved, or none of them
    const { error: saveError } = await supabase.from('products').insert(rows)
    if (saveError) setError(friendlyError(saveError))
    else setAdded(rows.length)
    setBusy('')
  }

  if (!loaded) {
    return error ? <p className="error" role="alert">{error}</p> : <p>Loading...</p>
  }
  if (companies.length === 0 || categories.length === 0) {
    return (
      <>
        <h1>Import products from Excel</h1>
        <p>
          Products need a company and a category. Add at least one{' '}
          <Link to="/admin/companies/new">company</Link> and one{' '}
          <Link to="/admin/categories">category</Link> first.
        </p>
      </>
    )
  }

  if (added !== null) {
    return (
      <>
        <h1>Import finished</h1>
        <div className="card form">
          <p role="status">
            <strong>{products(added)} added to {company.name}.</strong> They are on the website now.
          </p>
          <div className="row">
            <Link className="button" to={`/admin/products?company=${company.id}&photos=none`}>
              Add photos
            </Link>
            <button className="button secondary" onClick={startOver}>Import another file</button>
          </div>
        </div>
      </>
    )
  }

  const count = (status) => items.filter((item) => item.status === status).length
  const ready = items ? count('ready') : 0

  return (
    <>
      <div className="page-title">
        <h1>Import products from Excel</h1>
        <Link className="button secondary" to="/admin/products">Back to products</Link>
      </div>

      <div className="card form">
        <label className="field">
          1. Choose the company
          <select
            value={company ? companyId : ''}
            disabled={busy !== ''}
            onChange={(event) => {
              setCompanyId(event.target.value)
              startOver()
            }}
          >
            <option value="">Choose a company</option>
            {companies.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <div className="field">
          2. Fill in the Excel template
          <small>
            Download a new one after you add a category, so the category is in its dropdown list.
          </small>
          <div>
            <button className="button secondary" disabled={busy !== ''} onClick={handleTemplate}>
              {busy === 'template' ? 'Preparing...' : 'Download template'}
            </button>
          </div>
        </div>

        <label className="field">
          3. Upload the filled-in file
          <input
            type="file"
            accept=".xlsx"
            disabled={!company || busy !== ''}
            onChange={handleFile}
          />
          <small>
            {company ? 'Nothing is saved until you check the list and click Import.' : 'Choose the company first.'}
          </small>
        </label>
      </div>

      {busy === 'reading' && <p role="status">Checking the file...</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {items && (
        <>
          <h2>Check before importing</h2>
          <p role="status">
            {fileName}: {ready} ready, {count('skip')} skipped, {count('error')} to fix.
            {count('error') > 0 &&
              ' You can import the ready ones now, fix the others in Excel, then upload the same file again.'}
          </p>
          <div className="card table-scroll" tabIndex="0" role="region" aria-label="Products in the file">
            <table className="import-table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Status</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.row} className={`import-${item.status}`}>
                    <td>{item.row}</td>
                    <td>
                      <strong>{LABELS[item.status]}</strong>
                      {item.problems.map((problem) => <div key={problem}>{problem}</div>)}
                    </td>
                    <td>
                      {item.name || '(empty)'}
                      {item.values.description && (
                        <div className="muted">{item.values.description}</div>
                      )}
                    </td>
                    <td>{item.category || '(empty)'}</td>
                    <td>{formatPrice(item.price, item.price_unit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row">
            <button className="button" disabled={ready === 0 || busy !== ''} onClick={handleImport}>
              {busy === 'saving' ? 'Importing...' : `Import ${products(ready)}`}
            </button>
            <button className="button secondary" disabled={busy !== ''} onClick={startOver}>
              Cancel
            </button>
          </div>
        </>
      )}
    </>
  )
}

export default ProductImportPage
