import { Link } from 'react-router'
import { formatPrice } from '../lib/helpers'
import Picture from './Picture.jsx'

function ProductGrid({ products, showCompany = false }) {
  return (
    <ul className="product-grid">
      {products.map((product) => (
        <li key={product.id}>
          <Link className="product-card" to={`/products/${product.id}`}>
            <Picture className="product-photo" src={product.image_url} name={product.name} />
            <span className="product-text">
              <strong>{product.name}</strong>
              <span className="price">
                {product.price === null
                  ? 'Ask for price'
                  : formatPrice(product.price, product.price_unit)}
              </span>
              <span className="quiet">
                {showCompany ? product.companies.name : product.categories.name}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default ProductGrid
