import { Link } from 'react-router'
import { formatPrice } from '../lib/helpers'

const ACTIONS = { added: 'Added', changed: 'Changed', deleted: 'Deleted', imported: 'Imported' }

// The address of each kind of item. Categories and services have one page for all.
const PAGES = {
  company: (id) => `/admin/companies/${id}`,
  product: (id) => `/admin/products/${id}`,
  event: (id) => `/admin/events/${id}`,
  category: () => '/admin/categories',
  service: () => '/admin/services',
}

// Database column -> the words shown to the admin
const FIELDS = {
  name: 'Name',
  title: 'Title',
  description: 'Description',
  price: 'Price',
  price_unit: 'Price is per',
  company_id: 'Company',
  category_id: 'Category',
  image_url: 'Main photo',
  extra_image_urls: 'Other photos',
  logo_url: 'Logo',
  address: 'Address',
  maps_url: 'Google Maps link',
  email: 'Email',
  contact_number: 'Contact number',
  office_hours: 'Office hours',
  projects: 'Projects',
  event_date: 'Date',
  social_links: 'Social media links',
  services: 'Services offered',
}

// Short fields also show the old and new value
const SHOW_VALUES = [
  'name', 'title', 'price', 'price_unit', 'address', 'email', 'contact_number',
  'office_hours', 'event_date',
]

function describe(field, change) {
  const label = FIELDS[field] ?? field
  if (!SHOW_VALUES.includes(field)) return label
  const show = (value) => {
    if (field === 'price') return formatPrice(value)
    return value ?? 'empty'
  }
  return `${label}: ${show(change.from)} → ${show(change.to)}`
}

// Always Philippine time, wherever the admin is
function formatTime(value) {
  return new Date(value).toLocaleString('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
  })
}

function ActivityList({ items }) {
  return (
    <ul className="card list">
      {items.map((item) => {
        const changes = item.action === 'changed' ? Object.entries(item.changes) : []
        const title =
          item.action === 'imported' ? `${item.item_count} products from Excel` : item.item_name
        return (
          <li key={item.id} className="row">
            <span className={`activity-action activity-${item.action}`}>
              {ACTIONS[item.action]}
            </span>
            <div className="grow">
              {item.item_id && item.action !== 'deleted' ? (
                <Link to={PAGES[item.item_type](item.item_id)}>{title}</Link>
              ) : (
                <strong>{title}</strong>
              )}{' '}
              <span className="muted">
                {item.action === 'imported'
                  ? `(${item.company_name})`
                  : `(${item.item_type}${item.company_name ? ` of ${item.company_name}` : ''})`}
              </span>
              {changes.length > 0 && (
                <ul className="activity-changes">
                  {changes.map(([field, change]) => (
                    <li key={field}>{describe(field, change)}</li>
                  ))}
                </ul>
              )}
              <div className="muted">
                {item.admin_email} · {formatTime(item.created_at)}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default ActivityList
