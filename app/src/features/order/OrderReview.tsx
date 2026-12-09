import { useState } from 'react'
import { type Cart, type CartItem } from '../../api'

const money = (value: number | string, currency = 'USD') => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value))

function ProductImage({ item }: { item: CartItem }) {
  const [failed, setFailed] = useState(false)
  return failed
    ? <div className="product-image-unavailable large" role="img" aria-label={`${item.product.name} image unavailable`}>Image unavailable</div>
    : <img src={item.product.imageUrl} alt={item.product.name} onError={() => setFailed(true)} />
}

type Props = {
  cart: Pick<Cart, 'items' | 'total'>
  aiAddedProductIds: ReadonlySet<string>
  error: string
  loading: boolean
  onEdit: () => void
  onConfirm: () => void
  onRetry: () => void
}

export function OrderReview({ cart, aiAddedProductIds, error, loading, onEdit, onConfirm, onRetry }: Props) {
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0)
  return <section className="order-page" aria-labelledby="review-title">
    <div className="page-heading order-heading">
      <p className="eyebrow">Almost there</p>
      <h1 id="review-title">Review your order</h1>
      <button className="text-action" onClick={onEdit}>← Back to cart</button>
    </div>
    {error && <div className="notice error" role="alert">{error} <button onClick={onRetry}>Retry</button></div>}
    {loading && <p className="status" role="status" aria-live="polite">Resetting your demo cart…</p>}
    <div className="review-layout">
      <section className="review-items" aria-labelledby="review-items-title">
        <div className="review-heading"><h2 id="review-items-title">Your items</h2><button className="text-action" onClick={onEdit}>Edit cart</button></div>
        <div className="review-lines">{cart.items.map((item) => {
          const lineTotal = Number(item.product.price) * item.quantity
          return <div className="review-item" key={item.product.id}>
            <ProductImage item={item} />
            <div className="line-info"><strong>{item.product.name}</strong><small>{item.product.unit} · Qty {item.quantity} · {money(item.product.price, item.product.currency)}</small>{aiAddedProductIds.has(item.product.id) && <span className="ai-origin">Suggested by AI Assistant</span>}</div>
            <strong>{money(lineTotal, item.product.currency)}</strong>
          </div>
        })}</div>
        <div className="demo-notice"><span className="notice-icon" aria-hidden="true">i</span><p><strong>Demo order</strong><br />This project does not collect payment or delivery details. Confirming creates a sample order reference only.</p></div>
      </section>
      <aside className="review-summary" aria-labelledby="summary-title">
        <p className="eyebrow">Order total</p>
        <h2 id="summary-title">Summary</h2>
        <div className="summary-row"><span>Items ({itemCount})</span><span>{money(cart.total)}</span></div>
        <div className="summary-row"><span>Delivery</span><span>Not included</span></div>
        <div className="summary-total"><span>Total</span><strong>{money(cart.total)}</strong></div>
        <button className="primary" disabled={loading} onClick={onConfirm}>Confirm demo order <span aria-hidden="true">→</span></button>
        <p className="fine-print">No payment will be taken.</p>
      </aside>
    </div>
  </section>
}
