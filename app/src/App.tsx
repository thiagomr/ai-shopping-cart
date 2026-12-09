import { useCallback, useEffect, useRef, useState } from 'react'
import { api, type Cart, type Product } from './api'
import { AssistantPanel } from './features/assistant/AssistantPanel'
import { useAssistant } from './features/assistant/useAssistant'
import { CartPanel } from './features/cart/CartPanel'
import { CatalogSection } from './features/catalog/CatalogSection'
import { AdminPanel } from './features/admin/AdminPanel'
import { Confirmation } from './features/order/Confirmation'
import { OrderReview } from './features/order/OrderReview'
import { type CatalogFilters } from './features/catalog/useCatalog'
import { useCart, type ConfirmationSnapshot } from './features/cart/useCart'
import './App.css'

function App() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])
  const [filters, setFilters] = useState<CatalogFilters>({ query: '', category: '', diet: '', maxPrice: '', inStockOnly: true })
  const [busyProductId, setBusyProductId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [confirmedSnapshot, setConfirmedSnapshot] = useState<ConfirmationSnapshot | null>(null)
  const [mobileAssistantOpen, setMobileAssistantOpen] = useState(false)
  const mobileAssistantTriggerRef = useRef<HTMLButtonElement>(null)
  const mobileAssistantCloseRef = useRef<HTMLButtonElement>(null)
  const cartState = useCart()
  const assistant = useAssistant(cartState.cartId, cartState.mutate, cartState.markAiAdded)
  const navigate = useCallback((event: React.MouseEvent<HTMLAnchorElement>, destination: string) => {
    event.preventDefault()
    window.history.pushState({}, '', destination)
    setPath(destination)
    setNotice('')
    setMobileAssistantOpen(false)
  }, [])
  const goTo = useCallback((destination: string) => {
    window.history.pushState({}, '', destination)
    setPath(destination)
    setMobileAssistantOpen(false)
  }, [])
  const updateFilters = (next: CatalogFilters) => setFilters(next)
  const mutateProduct = (productId: string, action: () => Promise<Cart>) => {
    if (!cartState.cartId) return
    setBusyProductId(productId)
    void cartState.mutate(action).finally(() => setBusyProductId(null))
  }
  const add = (product: Product) => { if (cartState.cartId) mutateProduct(product.id, () => api.addItem(cartState.cartId!, product.id, 1)) }
  const isCatalog = path === '/' || path === '/shop'
  const isCart = path === '/cart'

  const removeFromCart = (productId: string) => {
    if (!cartState.cartId) return
    void cartState.mutate(() => api.removeItem(cartState.cartId!, productId)).then((success) => {
      if (success) cartState.clearAiAdded(productId)
    })
  }

  useEffect(() => {
    if (path === '/review' && !cartState.loading && cartState.cart && cartState.itemCount === 0) {
      goTo('/shop')
      setNotice('Your cart is empty, so there is nothing to review.')
    } else if (path === '/review' && !cartState.loading && !cartState.cart && cartState.error) {
      goTo('/shop')
      setNotice(cartState.error)
    }
  }, [cartState.cart, cartState.error, cartState.itemCount, cartState.loading, goTo, path])

  useEffect(() => {
    if (!mobileAssistantOpen) {
      mobileAssistantTriggerRef.current?.focus()
      return
    }
    mobileAssistantCloseRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileAssistantOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileAssistantOpen])

  const confirm = async () => {
    const snapshot = await cartState.confirmCart()
    if (snapshot) {
      setConfirmedSnapshot(snapshot)
      goTo('/confirmation')
    }
  }

  return <main>
    <header className="topbar">
      <a className="brand" href="/shop" onClick={(event) => navigate(event, '/shop')}><span className="brand-mark" aria-hidden="true">F</span><span>Fresh<em>Cart</em></span></a>
      <nav className="store-nav" aria-label="Store navigation"><a className={isCatalog ? 'active' : ''} href="/shop" onClick={(event) => navigate(event, '/shop')}>Shop</a><a className={path === '/assistant' ? 'active' : ''} href="/assistant" onClick={(event) => navigate(event, '/assistant')}>Ask FreshCart</a><a className={isCart ? 'active' : ''} href="/cart" onClick={(event) => navigate(event, '/cart')}>Cart</a><a className={path === '/admin' ? 'active' : ''} href="/admin" onClick={(event) => navigate(event, '/admin')}>Admin</a></nav>
      <a className="cart-link" aria-label={`Cart ${cartState.itemCount} ${cartState.itemCount === 1 ? 'item' : 'items'}`} href="/cart" onClick={(event) => navigate(event, '/cart')}><span className="cart-icon" aria-hidden="true">🛒</span><span className="cart-label">Cart</span> <span className="count">{cartState.itemCount}</span></a>
    </header>
    {isCatalog && <>{notice && <div className="notice" role="status">{notice}</div>}<section className="hero"><div><p className="eyebrow">Good morning, shopper</p><h1>Good food, already considered.</h1><p>Everyday groceries from a market that feels close to home.</p></div><div className="market-note"><span className="note-dot" /> Market open <span>/</span> {cartState.itemCount} in your cart</div></section><div className="layout"><CatalogSection filters={filters} cart={cartState.cart} onFiltersChange={updateFilters} onAdd={add} onDecrease={(productId, quantity) => mutateProduct(productId, () => api.updateItem(cartState.cartId!, productId, quantity))} onRemove={removeFromCart} onIncrease={(productId, quantity) => mutateProduct(productId, () => api.updateItem(cartState.cartId!, productId, quantity))} busyProductId={busyProductId} disabled={cartState.loading && !cartState.cart} /></div></>}
    {isCart && <section className="page-layout"><div className="page-heading"><p className="eyebrow">Your selections</p><h1>Take a closer look.</h1><p>Review your groceries and make any last changes before you head back to the market.</p></div><CartPanel cart={cartState.cart} error={cartState.error} loading={cartState.loading} itemCount={cartState.itemCount} aiAddedProductIds={cartState.aiAddedProductIds} onRetry={cartState.retry} onDecrease={(productId, quantity) => { if (cartState.cartId) void cartState.mutate(() => api.updateItem(cartState.cartId!, productId, quantity)) }} onIncrease={(productId, quantity) => { if (cartState.cartId) void cartState.mutate(() => api.updateItem(cartState.cartId!, productId, quantity)) }} onRemove={removeFromCart} /><button className="primary cart-review-action" disabled={!cartState.itemCount || cartState.loading} onClick={() => goTo('/review')}>Review order →</button></section>}
    {path === '/review' && cartState.cart && cartState.itemCount > 0 && <OrderReview cart={cartState.cart} aiAddedProductIds={cartState.aiAddedProductIds} error={cartState.error} loading={cartState.loading} onEdit={() => goTo('/cart')} onConfirm={confirm} onRetry={confirm} />}
    {path === '/confirmation' && (confirmedSnapshot ?? cartState.confirmationSnapshot) && <Confirmation snapshot={confirmedSnapshot ?? cartState.confirmationSnapshot!} onShop={() => goTo('/shop')} />}
    {path === '/review' && cartState.loading && !cartState.cart && <p className="status" role="status">Loading your cart…</p>}
    {path === '/confirmation' && !cartState.confirmationSnapshot && <p className="status" role="status">This confirmation is no longer available. <button className="text-action" onClick={() => goTo('/shop')}>Back to the market</button></p>}
    {path === '/assistant' && <section className="page-layout assistant-page"><div className="page-heading"><p className="eyebrow">A little help from FreshCart</p><h1>What are you cooking?</h1><p>Ask for ingredients, compare options, or build a meal from the market.</p></div><AssistantPanel {...assistant} busy={cartState.loading} /></section>}
    {path === '/admin' && <AdminPanel />}
    {!mobileAssistantOpen && path !== '/assistant' && path !== '/admin' && <button ref={mobileAssistantTriggerRef} className="mobile-assistant-trigger" aria-label="Open FreshCart assistant" onClick={() => setMobileAssistantOpen(true)}><span aria-hidden="true">✦</span></button>}
    {mobileAssistantOpen && <div className="modal-backdrop assistant-overlay" role="presentation" onClick={() => setMobileAssistantOpen(false)}><section className="modal assistant-modal" role="dialog" aria-modal="true" aria-labelledby="assistant-title" onClick={(event) => event.stopPropagation()}><button ref={mobileAssistantCloseRef} className="close" aria-label="Close FreshCart assistant" onClick={() => setMobileAssistantOpen(false)}>×</button><AssistantPanel {...assistant} busy={cartState.loading} /></section></div>}
  </main>
}

export default App
