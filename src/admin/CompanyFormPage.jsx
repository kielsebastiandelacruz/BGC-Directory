import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError, textOrNull } from '../lib/helpers'
import { saveWithImage } from '../lib/images'
import ImageField from './ImageField.jsx'

const PLATFORMS = ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'X', 'Website', 'Other']

const EMPTY_FORM = {
  name: '',
  description: '',
  address: '',
  maps_url: '',
  email: '',
  contact_number: '',
  office_hours: '',
  projects: '',
}

// Saves the social links and services of a company. Links that did not change are
// left alone, so the activity list only shows real changes. New rows are added
// before old ones are deleted, so a lost connection never erases existing data.
async function saveLinks(companyId, socials, serviceIds) {
  const { data: savedSocials, error: readError } = await supabase
    .from('company_socials')
    .select('id, platform, url')
    .eq('company_id', companyId)
    .order('id')
  if (readError) throw readError

  const wanted = socials.map(({ platform, url }) => ({ platform, url: url.trim() }))
  const same =
    wanted.length === savedSocials.length &&
    wanted.every(
      (row, index) =>
        row.platform === savedSocials[index].platform && row.url === savedSocials[index].url,
    )
  const newSocials = same ? [] : wanted
  const oldSocials = same ? [] : savedSocials

  if (newSocials.length > 0) {
    const { error } = await supabase
      .from('company_socials')
      .insert(newSocials.map((row) => ({ ...row, company_id: companyId })))
    if (error) throw error
  }
  if (oldSocials.length > 0) {
    const { error } = await supabase
      .from('company_socials')
      .delete()
      .in('id', oldSocials.map((row) => row.id))
    if (error) throw error
  }

  if (serviceIds.length > 0) {
    const { error } = await supabase.from('company_services').upsert(
      serviceIds.map((serviceId) => ({
        company_id: companyId,
        service_id: serviceId,
      })),
      { ignoreDuplicates: true },
    )
    if (error) throw error
  }
  let removeOld = supabase.from('company_services').delete().eq('company_id', companyId)
  if (serviceIds.length > 0) {
    removeOld = removeOld.not('service_id', 'in', `(${serviceIds.join(',')})`)
  }
  const { error } = await removeOld
  if (error) throw error
}

function CompanyFormPage() {
  const { id } = useParams() // empty when adding a new company
  const navigate = useNavigate()
  const savedId = useRef(id ?? null)

  const [form, setForm] = useState(EMPTY_FORM)
  const [image, setImage] = useState({ savedUrl: null, file: null, removed: false })
  const [socials, setSocials] = useState([])
  const [services, setServices] = useState([])
  const [serviceIds, setServiceIds] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    async function load() {
      const [servicesResult, companyResult] = await Promise.all([
        supabase.from('services').select('id, name').order('name'),
        id
          ? supabase
              .from('companies')
              .select('*, company_socials(id, platform, url), company_services(service_id)')
              .eq('id', id)
              .single()
          : { data: null, error: null },
      ])
      const loadError = servicesResult.error ?? companyResult.error
      if (loadError) {
        setError(friendlyError(loadError))
        return
      }

      setServices(servicesResult.data)
      const company = companyResult.data
      if (company) {
        setForm(
          Object.fromEntries(
            Object.keys(EMPTY_FORM).map((key) => [key, company[key] ?? '']),
          ),
        )
        setImage({ savedUrl: company.logo_url, file: null, removed: false })
        setSocials(
          company.company_socials
            .sort((a, b) => a.id - b.id)
            .map((row) => ({ ...row, key: row.id })),
        )
        setServiceIds(company.company_services.map((row) => row.service_id))
      }
      setLoaded(true)
    }
    load()
  }, [id])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function changeSocial(key, change) {
    setSocials((current) =>
      current.map((row) => (row.key === key ? { ...row, ...change } : row)),
    )
  }

  function toggleService(serviceId) {
    setServiceIds((current) =>
      current.includes(serviceId)
        ? current.filter((value) => value !== serviceId)
        : [...current, serviceId],
    )
  }

  async function saveCompany(logoUrl) {
    const values = {
      name: form.name.trim(),
      description: textOrNull(form.description),
      address: textOrNull(form.address),
      maps_url: textOrNull(form.maps_url),
      email: textOrNull(form.email),
      contact_number: textOrNull(form.contact_number),
      office_hours: textOrNull(form.office_hours),
      projects: textOrNull(form.projects),
      logo_url: logoUrl,
    }
    const table = supabase.from('companies')
    const request = savedId.current
      ? table.update(values).eq('id', savedId.current)
      : table.insert(values)
    const { data, error: saveError } = await request.select('id').single()
    if (saveError) throw saveError
    return data.id
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const companyId = await saveWithImage({
        folder: 'logos',
        image,
        save: async (logoUrl) => {
          const newId = await saveCompany(logoUrl)
          // From here on, trying again updates this company, not a second copy
          savedId.current = newId
          setImage({ savedUrl: logoUrl, file: null, removed: false })
          return newId
        },
      })
      await saveLinks(companyId, socials, serviceIds)
      navigate('/admin/companies')
    } catch (saveError) {
      setError(friendlyError(saveError))
      setBusy(false)
    }
  }

  if (!loaded) {
    return error ? <p className="error" role="alert">{error}</p> : <p>Loading...</p>
  }

  return (
    <>
      <h1>{id ? 'Edit company' : 'Add company'}</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <label className="field">
          Company name (required)
          <input
            name="name"
            required
            pattern=".*\S.*"
            title="Type the company name"
            value={form.name}
            onChange={handleChange}
          />
        </label>
        <ImageField label="Company logo" value={image} onChange={setImage} />
        <label className="field">
          Description
          <textarea name="description" rows="4" value={form.description} onChange={handleChange} />
        </label>
        <label className="field">
          Address
          <input name="address" value={form.address} onChange={handleChange} />
        </label>
        <label className="field">
          Google Maps link
          <input
            name="maps_url"
            type="url"
            pattern="https?://.+"
            title="Must start with https://"
            placeholder="https://maps.app.goo.gl/..."
            value={form.maps_url}
            onChange={handleChange}
          />
        </label>
        <div className="two-columns">
          <label className="field">
            Email
            <input name="email" type="email" value={form.email} onChange={handleChange} />
          </label>
          <label className="field">
            Contact number
            <input name="contact_number" value={form.contact_number} onChange={handleChange} />
          </label>
        </div>

        <fieldset>
          <legend>Social media links (optional)</legend>
          {socials.map((row, index) => (
            <div key={row.key} className="row">
              <select
                aria-label={`Platform ${index + 1}`}
                value={row.platform}
                onChange={(event) => changeSocial(row.key, { platform: event.target.value })}
              >
                {PLATFORMS.map((platform) => (
                  <option key={platform}>{platform}</option>
                ))}
              </select>
              <input
                className="grow"
                aria-label={`Link ${index + 1}`}
                type="url"
                required
                pattern="https?://.+"
                title="Must start with https://"
                placeholder="https://www.facebook.com/..."
                value={row.url}
                onChange={(event) => changeSocial(row.key, { url: event.target.value })}
              />
              <button
                type="button"
                className="button secondary"
                aria-label={`Remove link ${index + 1}`}
                onClick={() => setSocials(socials.filter((other) => other.key !== row.key))}
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="button secondary"
            onClick={() =>
              setSocials([...socials, { key: `new-${Date.now()}`, platform: 'Facebook', url: '' }])
            }
          >
            Add a link
          </button>
        </fieldset>

        <fieldset>
          <legend>Services offered (optional)</legend>
          {services.length === 0 && (
            <p className="muted">No services yet. Add them on the Services page.</p>
          )}
          <div className="checks">
            {services.map((service) => (
              <label key={service.id}>
                <input
                  type="checkbox"
                  checked={serviceIds.includes(service.id)}
                  onChange={() => toggleService(service.id)}
                />
                {service.name}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          Office hours (optional)
          <input
            name="office_hours"
            placeholder="Mon to Sat, 8:00 AM to 5:00 PM"
            value={form.office_hours}
            onChange={handleChange}
          />
        </label>
        <label className="field">
          Projects (optional)
          <textarea name="projects" rows="4" value={form.projects} onChange={handleChange} />
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="button" disabled={busy}>
            {busy ? 'Saving...' : 'Save company'}
          </button>
          <Link className="button secondary" to="/admin/companies">Cancel</Link>
        </div>
      </form>
    </>
  )
}

export default CompanyFormPage
