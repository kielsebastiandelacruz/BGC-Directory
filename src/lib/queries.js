import { supabase } from './supabase'

// Every question the customer pages ask the database is in this file.
// Each function returns the data, or throws an error.

export const PRODUCTS_PER_PAGE = 24

const COMPANY_CARD = 'id, name, logo_url, description, address'
const PRODUCT_CARD =
  'id, name, price, price_unit, image_url, company_id, companies(name), categories(name)'

async function run(request) {
  const { data, error } = await request
  if (error) throw error
  return data
}

// Addresses like /companies/abc are not real records
function isId(value) {
  return /^\d{1,15}$/.test(value ?? '')
}

// "cement 40kg" finds names that contain both words, in any order
function matchName(query, text) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  return words.reduce(
    (result, word) => result.ilike('name', `%${word.replace(/[\\%_]/g, '\\$&')}%`),
    query,
  )
}

export function loadServices() {
  return run(supabase.from('services').select('id, name').order('name'))
}

export function loadCategories() {
  return run(supabase.from('categories').select('id, name').order('name'))
}

export function loadCompanies() {
  return run(
    supabase.from('companies').select(`${COMPANY_CARD}, products(count)`).order('name'),
  )
}

export function loadEvents() {
  return run(
    supabase
      .from('events')
      .select('id, title, description, event_date, image_url')
      .order('event_date', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false }),
  )
}

// One company with its links and services. Returns null when it does not exist.
export async function loadCompany(id) {
  if (!isId(id)) return null
  return run(
    supabase
      .from('companies')
      .select('*, company_socials(id, platform, url), services(id, name)')
      .eq('id', id)
      .order('id', { referencedTable: 'company_socials' })
      .order('name', { referencedTable: 'services' })
      .maybeSingle(),
  )
}

// One service with the companies that offer it. Returns null when it does not exist.
export async function loadService(id) {
  if (!isId(id)) return null
  return run(
    supabase
      .from('services')
      .select(`id, name, companies(${COMPANY_CARD})`)
      .eq('id', id)
      .order('name', { referencedTable: 'companies' })
      .maybeSingle(),
  )
}

export async function loadProduct(id) {
  if (!isId(id)) return null
  return run(
    supabase
      .from('products')
      .select('*, companies(*), categories(name)')
      .eq('id', id)
      .maybeSingle(),
  )
}

// One page of products. "params" is the end of the page address, for example
// "q=cement&company=3&category=2&page=2"
export async function loadProducts(params) {
  const filters = new URLSearchParams(params)
  const page = readPage(filters)
  const company = filters.get('company')
  const category = filters.get('category')
  const start = (page - 1) * PRODUCTS_PER_PAGE

  let query = supabase
    .from('products')
    .select(PRODUCT_CARD, { count: 'exact' })
    .order('companies(name)')
    .order('name')
    .order('id')
    .range(start, start + PRODUCTS_PER_PAGE - 1)
  query = matchName(query, filters.get('q') ?? '')
  if (isId(company)) query = query.eq('company_id', company)
  if (isId(category)) query = query.eq('category_id', category)

  const { data, count, error } = await query
  // PGRST103 = a page number past the last page
  if (error?.code === 'PGRST103') return { products: [], total: 0 }
  if (error) throw error
  return { products: data, total: count }
}

export function readPage(filters) {
  const page = Number(filters.get('page'))
  return Number.isInteger(page) && page >= 1 && page <= 100000 ? page : 1
}

// Searches companies, services and products at the same time
export async function searchEverything(text) {
  if (!text) return { companies: [], services: [], products: [], total: 0 }
  const [companies, services, found] = await Promise.all([
    run(matchName(supabase.from('companies').select(COMPANY_CARD), text).order('name')),
    run(matchName(supabase.from('services').select('id, name'), text).order('name')),
    loadProducts(new URLSearchParams({ q: text }).toString()),
  ])
  return { companies, services, ...found }
}
