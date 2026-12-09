import { type Cart } from '../../api'

const money = (value: number | string, currency = 'USD') => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value))

type Props = { cart: Cart | null; error: string; loading: boolean; itemCount: number; aiAddedProductIds: ReadonlySet<string>; onRetry: () => void; onDecrease: (productId: string, quantity: number) => void; onIncrease: (productId: string, quantity: number) => void; onRemove: (productId: string) => void }
export function CartPanel({ cart, error, loading, itemCount, aiAddedProductIds, onRetry, onDecrease, onIncrease, onRemove }: Props) {
  return <section className="panel cart-panel" aria-labelledby="cart-title">
    <div className="panel-heading"><h2 id="cart-title">Your cart</h2><span>{itemCount} items</span></div>
    {error && <div className="notice error" role="alert">{error} <button onClick={onRetry}>Retry</button></div>}
    {!cart?.items.length ? <p className="empty">Your cart is waiting for something delicious.</p> : <div className="cart-items">{cart.items.map((item) => <div className="cart-item" key={item.product.id}>
      <div className="cart-product"><img src={item.product.imageUrl} alt={item.product.name} /><div><strong>{item.product.name}</strong>{aiAddedProductIds.has(item.product.id) && <small className="cart-ai-label"><span aria-hidden="true">✦</span> Added by AI assistant</small>}<small>{item.product.unit} · {money(item.product.price, item.product.currency)}</small></div></div>
      <div className="cart-purchase"><div className="quantity-control" aria-label={`${item.product.name} quantity`}><button aria-label={`Decrease ${item.product.name}`} disabled={loading} onClick={() => item.quantity === 1 ? onRemove(item.product.id) : onDecrease(item.product.id, item.quantity - 1)}>−</button><span>{item.quantity}</span><button aria-label={`Increase ${item.product.name}`} disabled={loading || item.quantity >= item.product.stock} onClick={() => onIncrease(item.product.id, item.quantity + 1)}>+</button></div><button className="remove" aria-label={`Remove ${item.product.name}`} disabled={loading} onClick={() => onRemove(item.product.id)}>Remove</button></div>
    </div>)}</div>}
    <div className="total"><span>Total</span><strong>{money(cart?.total ?? 0)}</strong></div>
  </section>
}
