import { Route, Routes } from 'react-router'
import ActivityPage from './ActivityPage.jsx'
import AdminLayout from './AdminLayout.jsx'
import CompaniesPage from './CompaniesPage.jsx'
import CompanyFormPage from './CompanyFormPage.jsx'
import DashboardPage from './DashboardPage.jsx'
import EventFormPage from './EventFormPage.jsx'
import EventsPage from './EventsPage.jsx'
import LoginPage from './LoginPage.jsx'
import NameListPage from './NameListPage.jsx'
import ProductFormPage from './ProductFormPage.jsx'
import ProductImportPage from './ProductImportPage.jsx'
import ProductsPage from './ProductsPage.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'

// Every admin page and its address. All of them start with /admin.
// AdminLayout blocks anyone who is not an admin.
function AdminApp() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="companies" element={<CompaniesPage />} />
        <Route path="companies/new" element={<CompanyFormPage key="new" />} />
        <Route path="companies/:id" element={<CompanyFormPage key="edit" />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/import" element={<ProductImportPage />} />
        <Route path="products/new" element={<ProductFormPage key="new" />} />
        <Route path="products/:id" element={<ProductFormPage key="edit" />} />
        <Route
          path="categories"
          element={
            <NameListPage
              key="categories"
              table="categories"
              title="Product categories"
              singular="category"
              hint="Every product belongs to one category. A category that still has products cannot be deleted."
            />
          }
        />
        <Route
          path="services"
          element={
            <NameListPage
              key="services"
              table="services"
              title="Services"
              singular="service"
              hint="These appear as checkboxes on the company form. Deleting a service also removes it from every company."
            />
          }
        />
        <Route path="events" element={<EventsPage />} />
        <Route path="events/new" element={<EventFormPage key="new" />} />
        <Route path="events/:id" element={<EventFormPage key="edit" />} />
        <Route path="activity" element={<ActivityPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default AdminApp
