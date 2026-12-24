import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import HomePage from './pages/HomePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

// Downloaded only when someone opens an /admin page, so customers get a faster site
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

function App() {
  return (
    <Suspense fallback={<p className="simple-page">Loading...</p>}>
      <Routes>
        {/* Customer pages (Phase 4 adds Directory, Services and Products) */}
        <Route path="/" element={<HomePage />} />

        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

export default App
