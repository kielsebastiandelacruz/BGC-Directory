import { Link } from 'react-router'
import { loadServices } from '../lib/queries'
import PageTop from '../site/PageTop.jsx'
import Status from '../site/Status.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'

function ServicesPage() {
  usePageTitle('Services')
  const { data: services, error } = useData(loadServices)

  return (
    <>
      <PageTop title="Services" text="Choose a service to see the businesses that offer it." />
      <section className="section">
        {!services && <Status error={error} />}
        {services?.length === 0 && <p className="notice">No services yet.</p>}
        {services?.length > 0 && (
          <ul className="service-list">
            {services.map((service) => (
              <li key={service.id}>
                <Link to={`/services/${service.id}`}>{service.name}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export default ServicesPage
