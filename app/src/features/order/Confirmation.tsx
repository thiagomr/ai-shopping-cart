import { type ConfirmationSnapshot } from '../cart/useCart'

const money = (value: number | string, currency = 'USD') => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value))

type Props = { snapshot: ConfirmationSnapshot; onShop: () => void }
export function Confirmation({ snapshot, onShop }: Props) {
  const itemCount = snapshot.cart.items.reduce((sum, item) => sum + item.quantity, 0)
  return <section className="confirmation-page" aria-labelledby="confirmation-title">
    <div className="confirmation-mark" aria-hidden="true">✓</div>
    <p className="eyebrow">Order confirmed</p>
    <h1 id="confirmation-title">Thanks for shopping with us.</h1>
    <p className="confirmation-intro">Your demo order is in the books. Here’s a copy for your records.</p>
    <div className="reference-card"><span>Order reference</span><strong>{snapshot.reference}</strong><span>Confirmed {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(snapshot.confirmedAt))}</span></div>
    <section className="confirmation-list" aria-labelledby="confirmation-items-title">
      <div className="review-heading"><h2 id="confirmation-items-title">Order summary ({itemCount} items)</h2><strong>{money(snapshot.cart.total)}</strong></div>
      {snapshot.cart.items.map((item) => <div className="confirmation-product" key={item.product.id}><span>{item.product.name}<small>{item.product.unit} · Qty {item.quantity}</small>{snapshot.aiAddedProductIds.has(item.product.id) && <em className="ai-origin">Suggested by AI Assistant</em>}</span><strong>{money(Number(item.product.price) * item.quantity, item.product.currency)}</strong></div>)}
    </section>
    <p className="confirmation-note" role="note">This is a portfolio demo. No payment, delivery, or fulfillment was requested.</p>
    <button className="primary" onClick={onShop}>Back to the market</button>
  </section>
}
