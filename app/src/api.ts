export type Product = {
  id: string
  name: string
  description: string
  imageUrl: string
  price: number | string
  currency: string
  category: string
  tags: string[]
  dietary: Record<string, boolean>
  unit: string
  stock: number
}

export type CartItem = { id: string; product: Product; quantity: number }
export type Cart = { id: string; status: 'active' | 'checked_out'; items: CartItem[]; total: number }
export type Recommendation = { productId: string; name: string; imageUrl: string; price: number; quantity: number; reason: string }
export type AssistantResponse = {
  message: string
  followUp?: string
  clarification?: boolean
  recommendations: Recommendation[]
  budget?: number
  totals: { proposed: number; cart: number; budget?: number; withinBudget?: boolean }
  requestId: string
}
export type AdminRun = {
  id: string
  requestId: string
  model: string
  status: 'success' | 'error'
  error: string | null
  latencyMs: number
  toolCallsCount: number
  inputTokens: number | null
  outputTokens: number | null
  costUsd: string | null
  costStatus: 'known' | 'unknown'
  createdAt: string
}
export type AdminRunsResponse = {
  items: AdminRun[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
  summary: { totalRuns: number; successfulRuns: number; failedRuns: number; inputTokens: number; outputTokens: number; toolCalls: number; knownCostUsd: number }
  range: { from: string; to: string }
}

const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try {
      const body = await response.json() as { message?: string | string[] }
      detail = Array.isArray(body.message) ? body.message.join(', ') : body.message ?? detail
    } catch {
      // Preserve the useful HTTP status when an error response is not JSON.
    }
    throw new Error(detail)
  }
  return response.json() as Promise<T>
}

export const api = {
  products: (params: { query?: string; category?: string; diet?: string; maxPrice?: string; inStockOnly?: boolean; offset?: number } = {}) => {
    const search = new URLSearchParams()
    Object.entries({ limit: 50, ...params }).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== false) search.set(key, String(value))
    })
    return request<Product[]>(`/products?${search}`)
  },
  product: (id: string) => request<Product>(`/products/${id}`),
  createCart: () => request<Cart>('/carts', { method: 'POST' }),
  cart: (id: string) => request<Cart>(`/carts/${id}`),
  addItem: (id: string, productId: string, quantity: number) => request<Cart>(`/carts/${id}/items`, { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
  updateItem: (id: string, productId: string, quantity: number) => request<Cart>(`/carts/${id}/items/${productId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
  removeItem: (id: string, productId: string) => request<Cart>(`/carts/${id}/items/${productId}`, { method: 'DELETE' }),
  chat: (payload: { cartId: string; conversationId?: string; message: string }) => request<AssistantResponse>('/assistant/chat', { method: 'POST', body: JSON.stringify(payload) }),
  adminRuns: (params: { from?: string; to?: string; page?: number; pageSize?: number } = {}) => {
    const search = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') search.set(key, String(value))
    })
    return request<AdminRunsResponse>(`/admin/assistant-runs?${search}`)
  },
}

export const cartStorageKey = 'grocery-cart-id'
