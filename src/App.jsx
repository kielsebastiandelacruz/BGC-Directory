import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import CompanyPage from './pages/CompanyPage.jsx'
import DirectoryPage from './pages/DirectoryPage.jsx'
import HomePage from './pages/HomePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProductPage from './pages/ProductPage.jsx'
import ProductsPage from './pages/ProductsPage.jsx'
import SearchPage from './pages/SearchPage.jsx'
import ServicePage from './pages/ServicePage.jsx'
import ServicesPage from './pages/ServicesPage.jsx'
import SiteLayout from './site/SiteLayout.jsx'

// Downloaded only when someone opens an /admin page, so customers get a faster site
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

function App() {
  return (
    <Suspense fallback={<p className="simple-page">Loading...</p>}>
      <Routes>
        {/* Customer pages. SiteLayout adds the header and footer. */}
        <Route element={<SiteLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/directory" element={<DirectoryPage />} />
          <Route path="/companies/:id" element={<CompanyPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<ServicePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="/admin/*" element={<AdminApp />} />
      </Routes>
    </Suspense>
  )
}

export default App
