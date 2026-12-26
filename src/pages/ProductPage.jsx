import { Link, useParams } from 'react-router'
import { formatPrice } from '../lib/helpers'
import { productPhotos } from '../lib/images'
import { loadProduct } from '../lib/queries'
import ContactLinks from '../site/ContactLinks.jsx'
import PhotoGallery from '../site/PhotoGallery.jsx'
import Status from '../site/Status.jsx'
import { useData } from '../site/useData'
import { usePageTitle } from '../site/usePageTitle'
import NotFoundPage from './NotFoundPage.jsx'

function ProductPage() {
  const { id } = useParams()
  const { data: product, error, loading } = useData(loadProduct, id)
  usePageTitle(product?.name ?? 'Product')

  if (error || product === undefined || loading) return <Status error={error} />
  if (product === null) return <NotFoundPage />

  const company = product.companies
  return (
    <article className="section product-page">
      <PhotoGallery key={product.id} photos={productPhotos(product)} name={product.name} />
      <div className="product-info">
        <p className="quiet">{product.categories.name}</p>
        <h1>{product.name}</h1>
        <p className="price price-large">
          {product.price === null
            ? 'Ask for price'
            : formatPrice(product.price, product.price_unit)}
        </p>
        {product.description && <p className="keep-lines">{product.description}</p>}

        <div className="seller">
          <p className="quiet">Available at</p>
          <h2><Link to={`/companies/${company.id}`}>{company.name}</Link></h2>
          {company.address && <p>{company.address}</p>}
          <ContactLinks company={company} />
        </div>
      </div>
    </article>
  )
}

export default ProductPage
