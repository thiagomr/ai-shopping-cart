import { useState } from 'react'
import { type Cart, type Product } from '../../api'
import { type CatalogFilters, useCatalog } from './useCatalog'

const money = (value: number | string, currency = 'USD') => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value))
const categoryImage: Record<string, string> = {
  produce: 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?auto=format&fit=crop&w=700&q=85',
  bakery: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=85',
  dairy: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=700&q=85',
  pantry: 'https://images.unsplash.com/photo-1553909489-cd47e0907980?auto=format&fit=crop&w=700&q=85',
}

function ProductImage({ product, large = false }: { product: Product; large?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <span className={`product-image-unavailable${large ? ' large' : ''}`} role="img" aria-label={`${product.name} image unavailable`}>Image unavailable</span>
  return <img src={product.imageUrl} alt={`${product.name}`} onError={() => setFailed(true)} />
}

type Props = { filters: CatalogFilters; cart: Cart | null; onFiltersChange: (filters: CatalogFilters) => void; onAdd: (product: Product) => void; onDecrease: (productId: string, quantity: number) => void; onRemove: (productId: string) => void; onIncrease: (productId: string, quantity: number) => void; busyProductId: string | null; disabled: boolean }
export function CatalogSection({ filters, cart, onFiltersChange, onAdd, onDecrease, onRemove, onIncrease, busyProductId, disabled }: Props) {
  const { products, loading, error, reload } = useCatalog(filters)
  const [selected, setSelected] = useState<Product | null>(null)
  return <section className="catalog" aria-labelledby="catalog-title">
    <div className="welcome-row"><div><p className="eyebrow">A few good things</p><h2 id="catalog-title">Shop the market</h2><p className="muted">Thoughtful staples, fresh picks, and pantry essentials.</p></div><span className="result-count"><span className="note-dot" /> Showing {products.length} in-stock groceries</span></div>
    <nav className="category-nav" aria-label="Product categories">{[['', 'All groceries'], ['produce', 'Produce'], ['bakery', 'Bakery'], ['pantry', 'Pantry'], ['dairy', 'Dairy & eggs']].map(([value, label]) => <button key={value} className={filters.category === value ? 'selected' : ''} onClick={() => onFiltersChange({ ...filters, category: value })}>{label}</button>)}</nav>
    <div className="seasonal-banner"><img src={categoryImage.produce} alt="Fresh green vegetables and produce at a market" /><div><span className="banner-kicker">A little greener</span><h3>Good things are growing.</h3><p>Fresh picks for the week, gathered in one place.</p><button onClick={() => onFiltersChange({ ...filters, category: 'produce' })}>Explore produce <span aria-hidden="true">→</span></button></div></div>
    <form className="filters" onSubmit={(event) => { event.preventDefault(); void reload() }}>
      <label className="search"><span className="sr-only">Search products</span><input value={filters.query} onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })} placeholder="Search products..." /><button type="submit">Search</button></label>
      <select aria-label="Category" value={filters.category} onChange={(event) => onFiltersChange({ ...filters, category: event.target.value })}><option value="">All categories</option><option value="produce">Produce</option><option value="pantry">Pantry</option><option value="dairy">Dairy</option><option value="bakery">Bakery</option></select>
      <select aria-label="Diet" value={filters.diet} onChange={(event) => onFiltersChange({ ...filters, diet: event.target.value })}><option value="">Any diet</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="glutenFree">Gluten free</option></select>
      <input aria-label="Maximum price" type="number" min="0" step="0.01" value={filters.maxPrice} onChange={(event) => onFiltersChange({ ...filters, maxPrice: event.target.value })} placeholder="Max price" />
      <label className="stock-filter"><input type="checkbox" checked={filters.inStockOnly} onChange={(event) => onFiltersChange({ ...filters, inStockOnly: event.target.checked })} /> In stock</label>
    </form>
    {error && <div className="notice error" role="alert">{error} <button onClick={() => void reload()}>Retry</button></div>}
    {loading && !products.length && <p className="status" role="status">Loading fresh picks...</p>}
    {!loading && !error && !products.length && <p className="status">No products match those filters. Try broadening your search.</p>}
    <div className="products">{products.map((product) => {
      const quantity = cart?.items.find((item) => item.product.id === product.id)?.quantity ?? 0
      const busy = busyProductId === product.id
      return <article className="product-card" key={product.id}>
      <button className="product-info" onClick={() => setSelected(product)}><span className="product-photo"><ProductImage product={product} /><span className="availability">{product.stock ? 'In stock' : 'Unavailable'}</span></span><span className="product-copy"><small className="product-category">{product.category}</small><strong>{product.name}</strong><small>{product.unit} · {product.stock} available</small></span></button>
      <div className="product-footer"><strong>{money(product.price, product.currency)}</strong>{quantity > 0 ? <div className="quantity-control" aria-label={`${product.name} quantity`}><button aria-label={`Decrease ${product.name}`} disabled={disabled || busy} onClick={() => quantity === 1 ? onRemove(product.id) : onDecrease(product.id, quantity - 1)}>−</button><span>{quantity}</span><button aria-label={`Increase ${product.name}`} disabled={disabled || busy || quantity >= product.stock} onClick={() => onIncrease(product.id, quantity + 1)}>+</button></div> : <button className="add-button" aria-label={`Add ${product.name} to cart`} disabled={!product.stock || disabled || busy} onClick={() => onAdd(product)}>{product.stock ? '+' : 'Unavailable'}</button>}</div>
    </article>})}</div>
    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="product-title" onClick={(event) => event.stopPropagation()}><button className="close" aria-label="Close product details" onClick={() => setSelected(null)}>×</button><div className="product-detail-image"><ProductImage product={selected} large /></div><h2 id="product-title">{selected.name}</h2><p>{selected.description}</p><p><strong>{money(selected.price, selected.currency)}</strong> · {selected.unit} · {selected.stock} available</p><button className="primary" disabled={!selected.stock || disabled} onClick={() => { onAdd(selected); setSelected(null) }}>Add to cart</button></div></div>}
  </section>
}
