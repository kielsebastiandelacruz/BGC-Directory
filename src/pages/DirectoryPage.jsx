import { useState } from 'react'
import { loadCompanies } from '../lib/queries'
import CompanyList from '../site/CompanyList.jsx'
import PageTop from '../site/PageTop.jsx'
import Status from '../site/Status.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'

function DirectoryPage() {
  usePageTitle('Directory')
  const { data: companies, error } = useData(loadCompanies)
  const [search, setSearch] = useState('')

  const text = search.trim().toLowerCase()
  const shown = companies?.filter((company) => company.name.toLowerCase().includes(text))

  return (
    <>
      <PageTop
        title="Directory"
        text={
          companies &&
          `${companies.length} registered ${companies.length === 1 ? 'business' : 'businesses'}`
        }
      >
        <input
          className="filter-input"
          type="search"
          aria-label="Search businesses"
          placeholder="Search businesses"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </PageTop>
      <section className="section">
        {!companies && <Status error={error} />}
        {shown?.length === 0 && (
          <p className="notice" role="status">
            {text ? `No business matches "${search.trim()}".` : 'No businesses yet.'}
          </p>
        )}
        {shown?.length > 0 && <CompanyList companies={shown} />}
      </section>
    </>
  )
}

export default DirectoryPage
