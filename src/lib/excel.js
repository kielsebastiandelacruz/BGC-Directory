import readExcelFile from 'read-excel-file/browser'
import writeExcelFile from 'write-excel-file/browser'
import { insertElementMarkupAccordingToOrderOfSiblings } from 'write-excel-file/utility'
import { COLUMNS, MAX_ROWS } from './productImport'

// Reads and creates Excel files. ProductImportPage downloads this code only when
// it is needed, so the other pages stay fast.

const PRODUCTS_SHEET = 'Products'
const MAX_SIZE = 5 * 1024 * 1024 // 5 MB

// Returns the rows of the "Products" sheet, or of the first sheet
export async function readProductSheet(file) {
  if (!/\.xlsx$/i.test(file.name)) {
    throw new Error('Choose an Excel file that ends in .xlsx. In Excel: File > Save As > Excel Workbook.')
  }
  if (file.size > MAX_SIZE) {
    throw new Error('This file is larger than 5 MB. Remove any pictures inside it.')
  }
  let sheets
  try {
    sheets = await readExcelFile(file)
  } catch (error) {
    console.warn('Could not read the Excel file:', error)
    throw new Error('This file cannot be opened. Save it again in Excel as an Excel Workbook (.xlsx).', {
      cause: error,
    })
  }
  const sheet =
    sheets.find((item) => item.sheet.trim().toLowerCase() === PRODUCTS_SHEET.toLowerCase()) ??
    sheets[0]
  return sheet?.data ?? []
}

// Adds a dropdown of the website's categories to the Category column (column B)
function categoryDropdown(count) {
  const rule =
    '<dataValidations count="1"><dataValidation type="list" allowBlank="1" ' +
    'showErrorMessage="1" errorTitle="Category" ' +
    'error="Choose a category from the list." ' +
    `sqref="B2:B${MAX_ROWS + 1}"><formula1>Categories!$A$2:$A$${count + 1}</formula1>` +
    '</dataValidation></dataValidations>'
  return {
    files: {
      transform: {
        'xl/worksheets/sheet{id}.xml': {
          transform: (xml, _options, { sheetIndex }) =>
            sheetIndex === 0
              ? insertElementMarkupAccordingToOrderOfSiblings(
                  xml,
                  'xl/worksheets/sheet{id}.xml',
                  'worksheet',
                  rule,
                )
              : xml,
        },
      },
    },
  }
}

const HELP = [
  ['Column', 'What to type', 'Example'],
  ['Product Name', 'Required. Include the size or color when the price is different.', 'Portland Cement 40kg'],
  ['Category', 'Required. Choose from the dropdown list.', 'Cement'],
  ['Description', 'Optional.', 'For general construction use'],
  ['Price', 'Optional. Numbers only. Leave it empty when there is no price.', '285'],
  ['Unit', 'Optional. What one price is for.', 'bag'],
  ['Photos', 'Do not put photos in this file. Add them on the website after the import.', ''],
]

function title(value) {
  return { value, fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#0B7A3E' }
}

// Downloads an empty template that already lists the website's categories
export async function downloadTemplate(categories) {
  await writeExcelFile(
    [
      {
        sheet: PRODUCTS_SHEET,
        data: [Object.values(COLUMNS).map(title)],
        columns: [{ width: 36 }, { width: 24 }, { width: 48 }, { width: 12 }, { width: 12 }],
        stickyRowsCount: 1,
      },
      {
        sheet: 'How to fill',
        data: HELP.map((cells, index) =>
          index === 0 ? cells.map(title) : cells.map((value) => ({ value, wrap: true })),
        ),
        columns: [{ width: 18 }, { width: 60 }, { width: 30 }],
      },
      {
        sheet: 'Categories',
        data: [[title('Category')], ...categories.map((item) => [{ value: item.name }])],
        columns: [{ width: 36 }],
      },
    ],
    { features: [categoryDropdown(categories.length)] },
  ).toFile('product-template.xlsx')
}
