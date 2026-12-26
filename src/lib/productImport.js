// The rules for the Excel import. This file only checks the rows. Reading the
// Excel file is in excel.js and saving is in src/admin/ProductImportPage.jsx.

export const MAX_ROWS = 1000
export const COLUMNS = {
  name: 'Product Name',
  category: 'Category',
  description: 'Description',
  price: 'Price',
  unit: 'Unit',
}
const REQUIRED_COLUMNS = ['name', 'category']
const MAX_PRICE = 9999999999

// "  Portland   CEMENT " and "Portland Cement" count as the same name
function simplify(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}

function isEmpty(cell) {
  return cell === null || cell === undefined || String(cell).trim() === ''
}

function readText(cell, column, problems) {
  if (isEmpty(cell)) return ''
  if (cell instanceof Date) {
    problems.push(`Excel changed the ${column} into a date. Type ' before it, like '1/2`)
    return ''
  }
  return String(cell).trim()
}

// Accepts 285, 285.50, "1,250.00", "₱285" and "PHP 285". Empty means no price.
function readPrice(cell, problems) {
  if (isEmpty(cell)) return null
  let price = NaN
  if (typeof cell === 'number') {
    price = cell
  } else if (typeof cell === 'string') {
    const text = cell.trim().replace(/^(₱|php|p)\s*/i, '')
    if (/^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(text)) price = Number(text.replaceAll(',', ''))
  }
  if (!Number.isFinite(price) || price < 0 || price > MAX_PRICE) {
    problems.push('Price must be a number, like 285 or 285.50')
    return null
  }
  return Math.round(price * 100) / 100
}

// Checks every row of the sheet. Returns one item per product:
// { row, status: 'ready' | 'skip' | 'error', problems, name, category, price, price_unit, values }
export function checkRows(sheet, categories, existingNames) {
  const headerIndex = sheet.findIndex((cells) => cells.some((cell) => !isEmpty(cell)))
  if (headerIndex === -1) throw new Error('This Excel file is empty.')

  const headers = sheet[headerIndex].map(simplify)
  const position = {}
  for (const [key, title] of Object.entries(COLUMNS)) {
    position[key] = headers.indexOf(simplify(title))
  }
  const missing = REQUIRED_COLUMNS.filter((key) => position[key] === -1)
  if (missing.length > 0) {
    const titles = missing.map((key) => `"${COLUMNS[key]}"`).join(' and ')
    throw new Error(`The first row must have the column ${titles}. Use the template.`)
  }

  const categoryByName = new Map(categories.map((item) => [simplify(item.name), item]))
  const saved = new Set(existingNames.map(simplify))
  const seen = new Map() // product name -> its first row in this file
  const items = []

  sheet.forEach((cells, index) => {
    if (index <= headerIndex) return
    const cell = (key) => (position[key] === -1 ? null : cells[position[key]])
    if (Object.keys(COLUMNS).every((key) => isEmpty(cell(key)))) return

    const row = index + 1 // the row number that Excel shows
    const problems = []
    const name = readText(cell('name'), 'product name', problems)
    const categoryName = readText(cell('category'), 'category', problems)
    const description = readText(cell('description'), 'description', problems)
    const unit = readText(cell('unit'), 'unit', problems).replace(/^per\s+/i, '')
    const price = readPrice(cell('price'), problems)
    const category = categoryByName.get(simplify(categoryName))

    if (!name && isEmpty(cell('name'))) problems.push('Product name is empty')
    if (!categoryName && isEmpty(cell('category'))) problems.push('Category is empty')
    else if (categoryName && !category) {
      problems.push(`Category "${categoryName}" is not on the website`)
    }

    let status = problems.length > 0 ? 'error' : 'ready'
    if (status === 'ready') {
      const key = simplify(name)
      if (saved.has(key)) {
        status = 'skip'
        problems.push('This company already has this product')
      } else if (seen.has(key)) {
        status = 'skip'
        problems.push(`Same name as row ${seen.get(key)}`)
      } else {
        seen.set(key, row)
      }
    }

    items.push({
      row,
      status,
      problems,
      name,
      category: category?.name ?? categoryName,
      price,
      price_unit: unit,
      values: {
        name,
        category_id: category?.id,
        description: description || null,
        price,
        price_unit: unit || null,
      },
    })
  })

  if (items.length === 0) throw new Error('There are no products below the column titles.')
  if (items.length > MAX_ROWS) {
    throw new Error(
      `This file has ${items.length} products. Split it into files of ${MAX_ROWS} or fewer.`,
    )
  }
  return items
}
