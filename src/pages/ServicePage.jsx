import { Link, useParams } from 'react-router'
import { loadService } from '../lib/queries'
import CompanyList from '../site/CompanyList.jsx'
import PageTop from '../site/PageTop.jsx'
import Status from '../site/Status.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'
import NotFoundPage from './NotFoundPage.jsx'

function ServicePage() {
  const { id } = useParams()
  const { data: service, error, loading } = useData(loadService, id)
  usePageTitle(service?.name ?? 'Service')

  if (error || service === undefined || loading) return <Status error={error} />
  if (service === null) return <NotFoundPage />

  const count = service.companies.length
  return (
    <>
      <PageTop
        title={service.name}
        text={`${count} ${count === 1 ? 'business offers' : 'businesses offer'} this service`}
      >
        <Link className="btn btn-night" to="/services">
          All services
        </Link>
      </PageTop>
      <section className="section">
        {count === 0 ? (
          <p className="notice">No business has listed this service yet.</p>
        ) : (
          <CompanyList companies={service.companies} />
        )}
      </section>
    </>
  )
}

export default ServicePage
