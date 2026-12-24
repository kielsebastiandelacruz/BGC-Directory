import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'

// The town drawing on the Home page. Every lit building is a registered
// business, and it is taller when the business lists more products.
// It is a drawing, not a real map.

const WIDTH = 1200
const HEIGHT = 380
const HALF_W = 38 // half the width of one lot
const HALF_H = 19 // half the height of one lot
const TOP = 96 // empty space above the town for the tall buildings

// Always gives the same "random" number (0 to 1) for the same lot
function pick(i, j) {
  const value = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return value - Math.floor(value)
}

// All lots that fit in the drawing, from back to front. Every 4th line is a street.
function makeLots() {
  const lots = []
  for (let i = -20; i <= 40; i++) {
    for (let j = -20; j <= 40; j++) {
      const x = WIDTH / 2 + (i - j) * HALF_W
      const y = TOP + (i + j) * HALF_H
      const isStreet = i % 4 === 0 || j % 4 === 0
      if (isStreet || x < -40 || x > WIDTH + 40 || y < TOP - 20 || y > HEIGHT + 60) continue
      lots.push({ key: `${i},${j}`, x, y, random: pick(i, j) })
    }
  }
  return lots.sort((a, b) => a.y - b.y)
}

const LOTS = makeLots()

// Lots for businesses: near the middle first, so phones show them too. Lots
// that are far apart are used first, so the first buildings do not hide each other.
function orderBusinessLots() {
  const distance = (lot) => Math.abs(lot.x - WIDTH / 2) + lot.random * 300
  const free = LOTS.filter((lot) => lot.y > TOP + 20 && lot.y < HEIGHT - 45).sort(
    (a, b) => distance(a) - distance(b),
  )
  const apart = []
  const rest = []
  for (const lot of free) {
    const crowded = apart.some(
      (other) => Math.abs(other.x - lot.x) < 85 && Math.abs(other.y - lot.y) < 85,
    )
    if (crowded) rest.push(lot)
    else apart.push(lot)
  }
  return [...apart, ...rest].map((lot) => lot.key)
}

const BUSINESS_LOTS = orderBusinessLots()

function Building({ x, y, height }) {
  const w = HALF_W - 7
  const h = HALF_H - 3.5
  const top = y - height
  return (
    <>
      <path className="face-left" d={`M${x - w} ${top} L${x} ${top + h} V${y + h} L${x - w} ${y}Z`} />
      <path className="face-right" d={`M${x + w} ${top} L${x} ${top + h} V${y + h} L${x + w} ${y}Z`} />
      <path className="face-top" d={`M${x} ${top - h} L${x + w} ${top} L${x} ${top + h} L${x - w} ${top}Z`} />
    </>
  )
}

function TownScene({ companies, search }) {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(null)
  const text = search.trim().toLowerCase()

  const businesses = useMemo(
    () => new Map(BUSINESS_LOTS.slice(0, companies.length).map((key, n) => [key, companies[n]])),
    [companies],
  )

  const labels = []
  const lots = LOTS.map((lot) => {
    const company = businesses.get(lot.key)
    if (!company) {
      return (
        <g key={lot.key} className="lot">
          <Building x={lot.x} y={lot.y} height={lot.random < 0.4 ? 0 : lot.random * 26} />
        </g>
      )
    }

    const height = 34 + Math.min(company.products[0].count, 30) * 1.4
    const matches = text !== '' && company.name.toLowerCase().includes(text)
    if (hovered === company.id || matches) {
      labels.push({ id: company.id, name: company.name, x: lot.x, y: lot.y - height - 26 })
    }
    return (
      <g
        key={lot.key}
        className={`lot business${matches ? ' found' : ''}${text && !matches ? ' dimmed' : ''}`}
        onClick={() => navigate(`/companies/${company.id}`)}
        onPointerEnter={() => setHovered(company.id)}
        onPointerLeave={() => setHovered(null)}
      >
        <Building x={lot.x} y={lot.y} height={height} />
      </g>
    )
  })

  // Hidden from screen readers because the list of businesses is right below it
  return (
    <svg
      className="town"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {lots}
      {labels.slice(0, 4).map((label) => (
        <text key={label.id} x={label.x} y={label.y} textAnchor="middle">{label.name}</text>
      ))}
    </svg>
  )
}

export default TownScene
