// Turns an empty text box into null, so the database stores "no value"
export function textOrNull(value) {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

// Turns database errors into messages an admin can understand
export function friendlyError(error) {
  if (error.code === '23505') return 'That name already exists. Use a different name.'
  if (error.code === '23503') return 'This is still being used, so it cannot be deleted.'
  if (error.code === '42501') return 'You are not allowed to do this. Log in again as an admin.'
  if (error.code === 'PGRST116') return 'This record was not found. It may have been deleted.'
  if (/failed to fetch|networkerror|load failed/i.test(error.message)) {
    return 'Cannot reach the database. Check your internet connection.'
  }
  return error.message
}

export function formatPrice(price, unit) {
  if (price === null) return 'No price'
  const amount = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(price)
  return unit ? `${amount} per ${unit}` : amount
}
