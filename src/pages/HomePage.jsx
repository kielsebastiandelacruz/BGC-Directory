import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { SITE } from '../lib/site'
import { loadCompanies, loadEvents, loadServices } from '../lib/queries'
import CompanyList from '../site/CompanyList.jsx'
import EventList from '../site/EventList.jsx'
import SearchBar from '../site/SearchBar.jsx'
import Status from '../site/Status.jsx'
import TownScene from '../site/TownScene.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'

const COMPANIES_SHOWN = 9
const SERVICES_SHOWN = 5
const NO_COMPANIES = []

function HomePage() {
  usePageTitle()
  const navigate = useNavigate()
  const [typed, setTyped] = useState('') // lights up matching buildings
  const events = useData(loadEvents)
  const companies = useData(loadCompanies)
  const services = useData(loadServices)

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-brand">
            <img src={SITE.logo} alt="" width="96" height="96" />
            <div>
              <h1>{SITE.acronym}</h1>
              <p>{SITE.name}</p>
            </div>
          </div>
          <div className="hero-search">
            <p>Find a business, product or service in Guiguinto, Bulacan.</p>
            <SearchBar
              label="Search businesses, products and services"
              placeholder="Try cement or plumbing"
              onType={setTyped}
              onSearch={(text) => {
                if (text) navigate(`/search?${new URLSearchParams({ q: text })}`)
              }}
            />
            {services.data?.length > 0 && (
              <ul className="hero-services" aria-label="Services">
                {services.data.slice(0, SERVICES_SHOWN).map((service) => (
                  <li key={service.id}>
                    <Link to={`/services/${service.id}`}>{service.name}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <TownScene companies={companies.data ?? NO_COMPANIES} search={typed} />
        {companies.data?.length > 0 && (
          <p className="town-note">Each lit building is a registered business.</p>
        )}
      </section>

      {/* Hidden when the admin has not added any event */}
      {(events.error || events.data?.length > 0) && (
        <section className="section">
          <h2>Featured events</h2>
          {events.error ? <Status error={events.error} /> : <EventList events={events.data} />}
        </section>
      )}

      <section className="section">
        <div className="section-title">
          <h2>Businesses</h2>
          <Link to="/directory">See the full directory</Link>
        </div>
        {!companies.data && <Status error={companies.error} />}
        {companies.data?.length === 0 && <p className="notice">No businesses yet.</p>}
        {companies.data?.length > 0 && (
          <CompanyList companies={companies.data.slice(0, COMPANIES_SHOWN)} />
        )}
      </section>
    </>
  )
}

export default HomePage
