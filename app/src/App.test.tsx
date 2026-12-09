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
})
