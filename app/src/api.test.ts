import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

afterEach(() => vi.restoreAllMocks())

describe('typed API client', () => {
  it('maps catalog filters into a request and returns products', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([{ id: 'p1', name: 'Beans', imageUrl: 'https://example.com/beans.jpg' }]), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.products({ query: 'beans', diet: 'vegan', maxPrice: '5', inStockOnly: true })).resolves.toEqual([{ id: 'p1', name: 'Beans', imageUrl: 'https://example.com/beans.jpg' }])
    expect(fetchMock).toHaveBeenCalledWith('/products?limit=50&query=beans&diet=vegan&maxPrice=5&inStockOnly=true', expect.objectContaining({ headers: { 'Content-Type': 'application/json' } }))
  })

  it('sends cart mutations with typed payloads and exposes server errors', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'cart-1' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Requested quantity exceeds stock' }), { status: 400 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.addItem('cart-1', 'product-1', 2)).resolves.toEqual({ id: 'cart-1' })
    await expect(api.updateItem('cart-1', 'product-1', 99)).rejects.toThrow('Requested quantity exceeds stock')
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST', body: JSON.stringify({ productId: 'product-1', quantity: 2 }) })
  })

  it('sends assistant requests with the active cart and message', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'Try beans', recommendations: [], totals: { proposed: 0, cart: 0 }, requestId: 'r1' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await api.chat({ cartId: 'cart-1', message: 'ingredients for tacos' })
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST', body: JSON.stringify({ cartId: 'cart-1', message: 'ingredients for tacos' }) })
  })
})
