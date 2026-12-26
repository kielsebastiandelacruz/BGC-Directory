import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError, textOrNull } from '../lib/helpers'
import { productPhotos, saveWithPhotos } from '../lib/images'
import PhotosField from './PhotosField.jsx'

const UNITS = ['piece', 'bag', 'box', 'kilo', 'meter', 'foot', 'liter', 'gallon', 'roll', 'sheet', 'set']

const EMPTY_FORM = {
  name: '',
  description: '',
  company_id: '',
  category_id: '',
  price: '',
  price_unit: '',
}

function ProductFormPage() {
  const { id } = useParams() // empty when adding a new product
  const navigate = useNavigate()
  // Go back to the same search and page of the product list
  const listAddress = `/admin/products${useLocation().state?.from ?? ''}`

  const [form, setForm] = useState(EMPTY_FORM)
  const [savedUrls, setSavedUrls] = useState([])
  const [photos, setPhotos] = useState([])
  const [preparing, setPreparing] = useState(false) // photos are being made smaller
  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    async function load() {
      const [companiesResult, categoriesResult, productResult] = await Promise.all([
        supabase.from('companies').select('id, name').order('name'),
        supabase.from('categories').select('id, name').order('name'),
        id
          ? supabase.from('products').select('*').eq('id', id).single()
          : { data: null, error: null },
      ])
      const loadError =
        companiesResult.error ?? categoriesResult.error ?? productResult.error
      if (loadError) {
        setError(friendlyError(loadError))
        return
      }

      setCompanies(companiesResult.data)
      setCategories(categoriesResult.data)
      const product = productResult.data
      if (product) {
        setForm(
          Object.fromEntries(
            Object.keys(EMPTY_FORM).map((key) => [key, String(product[key] ?? '')]),
          ),
        )
        const urls = productPhotos(product)
        setSavedUrls(urls)
        setPhotos(urls.map((url) => ({ url })))
      }
      setLoaded(true)
    }
    load()
  }, [id])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function saveProduct([mainUrl = null, ...extraUrls]) {
    const values = {
      name: form.name.trim(),
      description: textOrNull(form.description),
      company_id: Number(form.company_id),
      category_id: Number(form.category_id),
      price: form.price === '' ? null : Number(form.price),
      price_unit: textOrNull(form.price_unit),
      image_url: mainUrl,
      extra_image_urls: extraUrls,
    }
    const table = supabase.from('products')
    const request = id ? table.update(values).eq('id', id) : table.insert(values)
    const { error: saveError } = await request.select('id').single()
    if (saveError) throw saveError
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await saveWithPhotos({ folder: 'products', savedUrls, photos, save: saveProduct })
      navigate(listAddress)
    } catch (saveError) {
      setError(friendlyError(saveError))
      setBusy(false)
    }
  }

  if (!loaded) {
    return error ? <p className="error" role="alert">{error}</p> : <p>Loading...</p>
  }
  if (companies.length === 0 || categories.length === 0) {
    return (
      <>
        <h1>Add product</h1>
        <p>
          A product needs a company and a category. Add at least one{' '}
          <Link to="/admin/companies/new">company</Link> and one{' '}
          <Link to="/admin/categories">category</Link> first.
        </p>
      </>
    )
  }

  return (
    <>
      <h1>{id ? 'Edit product' : 'Add product'}</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <label className="field">
          Product name (required)
          <input
            name="name"
            required
            pattern=".*\S.*"
            title="Type the product name"
            value={form.name}
            onChange={handleChange}
          />
        </label>
        <div className="two-columns">
          <label className="field">
            Company (required)
            <select name="company_id" required value={form.company_id} onChange={handleChange}>
              <option value="">Choose a company</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>{company.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Category (required)
            <select name="category_id" required value={form.category_id} onChange={handleChange}>
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="two-columns">
          <label className="field">
            Price in pesos
            <input
              name="price"
              type="number"
              min="0"
              max="9999999999"
              step="0.01"
              value={form.price}
              onChange={handleChange}
            />
          </label>
          <label className="field">
            Price is per
            <input
              name="price_unit"
              list="units"
              placeholder="bag, piece, meter..."
              value={form.price_unit}
              onChange={handleChange}
            />
            <datalist id="units">
              {UNITS.map((unit) => <option key={unit} value={unit} />)}
            </datalist>
          </label>
        </div>
        <label className="field">
          Description
          <textarea name="description" rows="4" value={form.description} onChange={handleChange} />
        </label>
        <PhotosField photos={photos} onChange={setPhotos} onPreparing={setPreparing} />

        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="button" disabled={busy || preparing}>
            {busy ? 'Saving...' : 'Save product'}
          </button>
          <Link className="button secondary" to={listAddress}>Cancel</Link>
        </div>
      </form>
    </>
  )
}

export default ProductFormPage
