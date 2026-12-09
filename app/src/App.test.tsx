import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const product = { id: 'p1', name: 'Black beans', description: 'Beans', price: 2.5, currency: 'USD', category: 'pantry', tags: ['vegan'], dietary: { vegan: true }, unit: 'can', stock: 5, imageUrl: 'https://example.com/black-beans.jpg' }
const cart = { id: 'cart-1', status: 'active', items: [], total: 0 }

describe('catalog and cart flow', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/shop')
    localStorage.clear()
    vi.restoreAllMocks()
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (url.startsWith('/products')) return Promise.resolve(new Response(JSON.stringify([product]), { status: 200 }))
      if (url === '/assistant/chat') return Promise.resolve(new Response(JSON.stringify({ message: 'Here are some beans.', recommendations: [{ productId: 'p1', name: product.name, imageUrl: product.imageUrl, price: product.price, quantity: 1, reason: 'A pantry staple.' }], totals: { proposed: product.price, cart: 0, budget: 5, withinBudget: true }, requestId: 'request-1' }), { status: 200 }))
      if (init?.method === 'POST' && url === '/carts') return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
      if (url === '/carts/cart-1') return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
      if (init?.method === 'DELETE') return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
      return Promise.resolve(new Response(JSON.stringify({ ...cart, items: [{ id: 'i1', product, quantity: 1 }], total: 2.5 }), { status: 200 }))
    }))
  })

  it('keeps search in the catalog and exposes an accessible header cart', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Shop the market' })).toBeInTheDocument()
    expect(screen.queryByRole('searchbox', { name: 'Search groceries' })).not.toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search products...')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cart 0 items' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open FreshCart assistant' })).toBeInTheDocument()
  })

  it('opens the mobile assistant overlay without changing the route or losing its flow', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Open FreshCart assistant' }))
    expect(screen.getByRole('dialog', { name: 'Ask FreshCart' })).toBeInTheDocument()
    const input = screen.getByRole('textbox', { name: 'Ask the grocery assistant' })
    fireEvent.change(input, { target: { value: 'beans for dinner' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByText('Here are some beans.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/shop')
    fireEvent.click(screen.getByRole('button', { name: 'Close FreshCart assistant' }))
    expect(screen.queryByRole('dialog', { name: 'Ask FreshCart' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open FreshCart assistant' })).toHaveFocus()
  })

  it('renders the catalog product grid structure for multiple cards', async () => {
    const products = [
      product,
      { ...product, id: 'p2', name: 'Brown rice', category: 'pantry' },
      { ...product, id: 'p3', name: 'Fresh apples', category: 'produce' },
    ]
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (url.startsWith('/products')) return Promise.resolve(new Response(JSON.stringify(products), { status: 200 }))
      if (init?.method === 'POST' && url === '/carts') return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
      return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
    }))
    const { container } = render(<App />)
    expect(await screen.findByText('Fresh apples')).toBeInTheDocument()
    expect(container.querySelectorAll('.products > .product-card')).toHaveLength(3)
  })

  it('creates an anonymous cart, filters products, and adds a product', async () => {
    render(<App />)
    expect(await screen.findByText('Black beans')).toBeInTheDocument()
    expect(localStorage.getItem('grocery-cart-id')).toBe('cart-1')

    fireEvent.click(screen.getByRole('button', { name: 'Add Black beans to cart' }))
    await waitFor(() => expect(screen.getByRole('link', { name: /Cart 1/ })).toBeInTheDocument())
    fireEvent.click(await screen.findByRole('link', { name: /Cart 1/ }))
    await waitFor(() => expect(screen.getByText('1 items')).toBeInTheDocument())
    expect(screen.getByRole('img', { name: product.name })).toHaveAttribute('src', product.imageUrl)
    expect(screen.getAllByText('Black beans')).toHaveLength(1)
    expect(screen.queryByText('Added by AI assistant')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Decrease Black beans' }))
    expect(await screen.findByText('Your cart is waiting for something delicious.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Shop' }))
    expect(await screen.findByRole('button', { name: 'Add Black beans to cart' })).toBeInTheDocument()
  })

  it('renders assistant recommendations and supports add-all', async () => {
    window.history.replaceState({}, '', '/assistant')
    render(<App />)
    const input = await screen.findByRole('textbox', { name: 'Ask the grocery assistant' })
    fireEvent.change(input, { target: { value: 'beans for dinner' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByText('Here are some beans.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: product.name })).toHaveAttribute('src', product.imageUrl)
    expect(screen.getByText(/Proposed .*2[.,]50 .*5[.,]00 budget/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Unselect all' }))
    expect(screen.getByRole('button', { name: 'Add all valid recommendations' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add all valid recommendations' }))
    fireEvent.click(await screen.findByRole('link', { name: /Cart 1/ }))
    await waitFor(() => expect(screen.getByText('1 items')).toBeInTheDocument())
    expect(screen.getByText('Added by AI assistant')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Decrease Black beans' }))
    expect(await screen.findByText('Your cart is waiting for something delicious.')).toBeInTheDocument()
    expect(screen.queryByText('Added by AI assistant')).not.toBeInTheDocument()
  })

  it('marks a single successful assistant recommendation', async () => {
    window.history.replaceState({}, '', '/assistant')
    render(<App />)
    const input = await screen.findByRole('textbox', { name: 'Ask the grocery assistant' })
    fireEvent.change(input, { target: { value: 'beans for dinner' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    await screen.findByText('Here are some beans.')
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    fireEvent.click(await screen.findByRole('link', { name: /Cart 1/ }))
    await waitFor(() => expect(screen.getByText('1 items')).toBeInTheDocument())
    expect(screen.getByText('Added by AI assistant')).toBeInTheDocument()
  })

  it('does not mark a failed assistant recommendation', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (url.startsWith('/products')) return Promise.resolve(new Response(JSON.stringify([product]), { status: 200 }))
      if (url === '/assistant/chat') return Promise.resolve(new Response(JSON.stringify({ message: 'Here are some beans.', recommendations: [{ productId: 'p1', name: product.name, imageUrl: product.imageUrl, price: product.price, quantity: 1, reason: 'A pantry staple.' }], totals: { proposed: product.price, cart: 0, budget: 5, withinBudget: true }, requestId: 'request-1' }), { status: 200 }))
      if (init?.method === 'POST' && url === '/carts') return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
      if (url === '/carts/cart-1') return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
      if (init?.method === 'POST' && url === '/carts/cart-1/items') return Promise.resolve(new Response(JSON.stringify({ message: 'Out of stock' }), { status: 409 }))
      return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
    }))
    window.history.replaceState({}, '', '/assistant')
    render(<App />)
    const input = await screen.findByRole('textbox', { name: 'Ask the grocery assistant' })
    fireEvent.change(input, { target: { value: 'beans for dinner' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    await screen.findByText('Here are some beans.')
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    fireEvent.click(await screen.findByRole('link', { name: /Cart 0/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Out of stock')
    expect(screen.queryByText('Added by AI assistant')).not.toBeInTheDocument()
  })

  it('uses the backend image for cards and details and exposes image failures', async () => {
    render(<App />)
    const image = await screen.findByRole('img', { name: 'Black beans' })
    expect(image).toHaveAttribute('src', product.imageUrl)

    fireEvent.error(image)
    expect(screen.getByRole('img', { name: 'Black beans image unavailable' })).toBeInTheDocument()

    fireEvent.click(screen.getByText('Black beans'))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Black beans' })).toHaveAttribute('src', product.imageUrl)
  })

  it('navigates to Admin and renders operation history with pagination', async () => {
    window.history.replaceState({}, '', '/admin')
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.startsWith('/admin/assistant-runs')) return Promise.resolve(new Response(JSON.stringify({
        items: [{ id: 'run-1', requestId: 'request-1', model: 'gpt-test', status: 'success', error: null, latencyMs: 120, toolCallsCount: 2, inputTokens: 10, outputTokens: 20, costUsd: '0.0012', costStatus: 'known', createdAt: '2026-12-09T12:00:00.000Z' }],
        pagination: { page: 1, pageSize: 10, total: 11, totalPages: 2 },
        summary: { totalRuns: 11, successfulRuns: 10, failedRuns: 1, inputTokens: 100, outputTokens: 200, toolCalls: 4, knownCostUsd: 0.0123 },
        range: { from: '2026-12-01T00:00:00.000Z', to: '2026-12-09T00:00:00.000Z' },
      }), { status: 200 }))
      return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
    }))
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'AI operations.' })).toBeInTheDocument()
    expect(await screen.findByText('gpt-test')).toBeInTheDocument()
    expect(screen.getByText('$0.0012')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(screen.getByText(/Page 1 of 2/)).toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled()
  })

  it('reviews a populated cart and confirms it into a fresh cart', async () => {
    const populatedCart = { ...cart, items: [{ id: 'i1', product, quantity: 2 }], total: 5 }
    const freshCart = { id: 'cart-2', status: 'active' }
    window.history.replaceState({}, '', '/review')
    localStorage.setItem('grocery-cart-id', 'cart-1')
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (url === '/carts/cart-1') return Promise.resolve(new Response(JSON.stringify(populatedCart), { status: 200 }))
      if (init?.method === 'DELETE') return Promise.resolve(new Response(JSON.stringify({ ...populatedCart, items: [], total: 0 }), { status: 200 }))
      if (init?.method === 'POST' && url === '/carts') return Promise.resolve(new Response(JSON.stringify(freshCart), { status: 200 }))
      return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
    }))

    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Review your order' })).toBeInTheDocument()
    expect(screen.getByText('Black beans')).toBeInTheDocument()
    expect(screen.queryByText('Suggested by AI Assistant')).not.toBeInTheDocument()
    expect(screen.getAllByText(/5[.,]00/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /Confirm demo order/ }))
    expect(await screen.findByRole('heading', { name: 'Thanks for shopping with us.' })).toBeInTheDocument()
    expect(screen.getByText('FC-', { exact: false })).toBeInTheDocument()
    expect(localStorage.getItem('grocery-cart-id')).toBe('cart-2')
    expect(screen.getByRole('link', { name: /Cart 0/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to the market' }))
    expect(window.location.pathname).toBe('/shop')
  })

  it('redirects an empty review to the shop with an explanation', async () => {
    window.history.replaceState({}, '', '/review')
    render(<App />)
    expect(await screen.findByText('Your cart is empty, so there is nothing to review.')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/shop')
  })

  it('keeps cleanup failures on review and retries confirmation', async () => {
    const populatedCart = { ...cart, items: [{ id: 'i1', product, quantity: 1 }], total: 2.5 }
    let removeAttempts = 0
    window.history.replaceState({}, '', '/review')
    localStorage.setItem('grocery-cart-id', 'cart-1')
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (url === '/carts/cart-1') return Promise.resolve(new Response(JSON.stringify(populatedCart), { status: 200 }))
      if (init?.method === 'DELETE' && removeAttempts++ === 0) return Promise.resolve(new Response(JSON.stringify({ message: 'Temporary cleanup failure' }), { status: 503 }))
      if (init?.method === 'DELETE') return Promise.resolve(new Response(JSON.stringify({ ...populatedCart, items: [], total: 0 }), { status: 200 }))
      if (init?.method === 'POST' && url === '/carts') return Promise.resolve(new Response(JSON.stringify({ ...cart, id: 'cart-2' }), { status: 200 }))
      return Promise.resolve(new Response(JSON.stringify(cart), { status: 200 }))
    }))

    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /Confirm demo order/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Temporary cleanup failure')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('heading', { name: 'Thanks for shopping with us.' })).toBeInTheDocument()
  })
})
