import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, cartStorageKey, type AssistantResponse, type Cart, type Product, type Recommendation } from './api'
import './App.css'

const money = (value: number | string, currency = 'USD') => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value))

function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<Cart | null>(null)
  const [cartId, setCartId] = useState(() => localStorage.getItem(cartStorageKey))
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [diet, setDiet] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [inStockOnly, setInStockOnly] = useState(true)
  const [selected, setSelected] = useState<Product | null>(null)
  const [busy, setBusy] = useState(false)
  const [catalogError, setCatalogError] = useState('')
  const [cartError, setCartError] = useState('')
  const [assistantError, setAssistantError] = useState('')
  const [message, setMessage] = useState('')
  const [assistant, setAssistant] = useState<AssistantResponse[]>([])
  const [conversationId] = useState<string>()
  const [assistantBusy, setAssistantBusy] = useState(false)

  const loadProducts = useCallback(async () => {
    setBusy(true); setCatalogError('')
    try { setProducts(await api.products({ query, category, diet, maxPrice, inStockOnly })) }
    catch (error) { setCatalogError(error instanceof Error ? error.message : 'Unable to load products.') }
    finally { setBusy(false) }
  }, [category, diet, inStockOnly, maxPrice, query])

  const loadCart = useCallback(async (id: string) => {
    try { setCart(await api.cart(id)); setCartError('') }
    catch (error) {
      localStorage.removeItem(cartStorageKey); setCartId(null); setCart(null)
      setCartError(error instanceof Error ? 'Your previous cart expired. A new cart will be created.' : 'Unable to load your cart.')
    }
  }, [])

  useEffect(() => { void loadProducts() }, [loadProducts])
  useEffect(() => {
    if (cartId) void loadCart(cartId)
    else void api.createCart().then((created) => { localStorage.setItem(cartStorageKey, created.id); setCartId(created.id); setCart(created) }).catch(() => setCartError('Unable to create a cart. Please retry.'))
  }, [cartId, loadCart])

  const mutateCart = async (action: () => Promise<Cart>) => {
    setBusy(true); setCartError('')
    try { setCart(await action()) }
    catch (error) { setCartError(error instanceof Error ? error.message : 'Cart update failed.') }
    finally { setBusy(false) }
  }
  const add = (product: Product, quantity = 1) => cartId && void mutateCart(() => api.addItem(cartId, product.id, quantity))
  const itemCount = useMemo(() => cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0, [cart])

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = message.trim()
    if (!cartId || !trimmed || trimmed.length > 2000) return
    setAssistantBusy(true); setAssistantError('')
    try {
      const response = await api.chat({ cartId, conversationId, message: trimmed })
      setAssistant((previous) => [...previous, response]); setMessage('')
    } catch (error) { setAssistantError(error instanceof Error ? error.message : 'Assistant request failed.') }
    finally { setAssistantBusy(false) }
  }
  const addRecommendation = (recommendation: Recommendation) => {
    if (cartId) void mutateCart(() => api.addItem(cartId, recommendation.productId, recommendation.quantity))
  }
  const addAllRecommendations = async (recommendations: Recommendation[]) => {
    if (!cartId) return
    setBusy(true); setCartError('')
    const failures: string[] = []
    try {
      for (const recommendation of recommendations) {
        try { setCart(await api.addItem(cartId, recommendation.productId, recommendation.quantity)) }
        catch { failures.push(recommendation.name) }
      }
      if (failures.length) setCartError(`Could not add: ${failures.join(', ')}. Other recommendations were added.`)
    } finally { setBusy(false) }
  }

  return (
    <main>
      <header className="topbar"><a className="brand" href="/">Fresh<span>Cart</span></a><span className="cart-count" aria-label={`${itemCount} items in cart`}>🛒 {itemCount}</span></header>
      <section className="hero"><p className="eyebrow">Good food, made simple</p><h1>Your everyday grocery run.</h1><p>Fresh picks, honest prices, and a little help when you need it.</p></section>
      <div className="layout">
        <section className="catalog" aria-labelledby="catalog-title">
          <div className="section-heading"><div><p className="eyebrow">Browse the market</p><h2 id="catalog-title">What are you cooking?</h2></div><span className="result-count">{products.length} items</span></div>
          <form className="filters" onSubmit={(event) => { event.preventDefault(); void loadProducts() }}>
            <label className="search"><span className="sr-only">Search products</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products..." /><button type="submit">Search</button></label>
            <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option><option value="produce">Produce</option><option value="pantry">Pantry</option><option value="dairy">Dairy</option><option value="bakery">Bakery</option></select>
            <select aria-label="Diet" value={diet} onChange={(event) => setDiet(event.target.value)}><option value="">Any diet</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="glutenFree">Gluten free</option></select>
            <input aria-label="Maximum price" type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Max price" />
            <label className="stock-filter"><input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} /> In stock</label>
          </form>
          {catalogError && <div className="notice error" role="alert">{catalogError} <button onClick={() => void loadProducts()}>Retry</button></div>}
          {busy && !products.length && <p className="status" role="status">Loading fresh picks...</p>}
          {!busy && !catalogError && !products.length && <p className="status">No products match those filters. Try broadening your search.</p>}
          <div className="products">{products.map((product) => <article className="product-card" key={product.id}><button className="product-info" onClick={() => setSelected(product)}><span className="product-icon" aria-hidden="true">🥬</span><span><strong>{product.name}</strong><small>{product.unit} · {product.stock} available</small></span></button><div className="product-footer"><strong>{money(product.price, product.currency)}</strong><button className="add-button" disabled={!product.stock || busy} onClick={() => add(product)}>+ Add</button></div></article>)}</div>
          {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="product-title" onClick={(event) => event.stopPropagation()}><button className="close" aria-label="Close product details" onClick={() => setSelected(null)}>×</button><span className="product-icon large" aria-hidden="true">🥬</span><h2 id="product-title">{selected.name}</h2><p>{selected.description}</p><p><strong>{money(selected.price, selected.currency)}</strong> · {selected.unit}</p><button className="primary" onClick={() => { add(selected); setSelected(null) }}>Add to cart</button></div></div>}
        </section>
        <aside className="side-column">
          <section className="panel cart-panel" aria-labelledby="cart-title">
            <div className="panel-heading"><h2 id="cart-title">Your cart</h2><span>{itemCount} items</span></div>
            {cartError && <div className="notice error" role="alert">{cartError} {!cart && <button onClick={() => { localStorage.removeItem(cartStorageKey); setCartId(null) }}>Retry</button>}</div>}
            {!cart?.items.length ? <p className="empty">Your cart is waiting for something delicious.</p> : <div className="cart-items">{cart.items.map((item) => (
              <div className="cart-item" key={item.product.id}>
                <div><strong>{item.product.name}</strong><small>{money(item.product.price, item.product.currency)}</small></div>
                <div className="quantity">
                  <button aria-label={`Decrease ${item.product.name}`} disabled={busy || item.quantity <= 1} onClick={() => { if (cartId) void mutateCart(() => api.updateItem(cartId, item.product.id, item.quantity - 1)) }}>−</button>
                  <span>{item.quantity}</span>
                  <button aria-label={`Increase ${item.product.name}`} disabled={busy || item.quantity >= item.product.stock} onClick={() => { if (cartId) void mutateCart(() => api.updateItem(cartId, item.product.id, item.quantity + 1)) }}>+</button>
                  <button className="remove" aria-label={`Remove ${item.product.name}`} onClick={() => { if (cartId) void mutateCart(() => api.removeItem(cartId, item.product.id)) }}>Remove</button>
                </div>
              </div>
            ))}</div>}
            <div className="total"><span>Total</span><strong>{money(cart?.total ?? 0)}</strong></div>
          </section>
          <section className="panel assistant-panel" aria-labelledby="assistant-title"><div className="panel-heading"><h2 id="assistant-title">Ask FreshCart</h2><span>✦</span></div><div className="messages" aria-live="polite">{!assistant.length && <p className="assistant-intro">Tell me what you’re planning to cook, and I’ll find the ingredients.</p>}{assistant.map((response, index) => <div className="assistant-response" key={`${response.requestId}-${index}`}><p>{response.message}</p>{response.followUp && <small>{response.followUp}</small>}{response.totals.budget !== undefined && <p className={response.totals.withinBudget ? 'budget good' : 'budget'}>Proposed {money(response.totals.proposed)} of {money(response.totals.budget)} budget</p>}{response.recommendations.length > 0 && <><div className="recommendations">{response.recommendations.map((recommendation) => <div className="recommendation" key={recommendation.productId}><div><strong>{recommendation.name}</strong><small>{recommendation.quantity} × {money(recommendation.price)} · {recommendation.reason}</small></div><button disabled={busy} onClick={() => addRecommendation(recommendation)}>Add</button></div>)}</div><button className="add-all" disabled={busy} onClick={() => void addAllRecommendations(response.recommendations)}>Add all valid recommendations</button></>}</div>)}</div>{assistantError && <div className="notice error" role="alert">{assistantError} <button onClick={() => setAssistantError('')}>Dismiss</button></div>}<form className="chat-form" onSubmit={sendMessage}><input aria-label="Ask the grocery assistant" value={message} maxLength={2000} onChange={(event) => setMessage(event.target.value)} placeholder="e.g. ingredients for tacos..." disabled={assistantBusy} /><button className="primary" disabled={assistantBusy || !message.trim()}>{assistantBusy ? 'Thinking...' : 'Ask'}</button></form></section>
        </aside>
      </div>
    </main>
  )
}

export default App
