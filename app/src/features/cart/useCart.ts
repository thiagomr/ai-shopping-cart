import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, cartStorageKey, type Cart } from '../../api'

export function useCart() {
  const [cartId, setCartId] = useState(() => localStorage.getItem(cartStorageKey))
  const [cart, setCart] = useState<Cart | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [aiAddedProductIds, setAiAddedProductIds] = useState<Set<string>>(() => new Set())
  const initialized = useRef(false)

  const create = useCallback(async () => {
    setLoading(true)
    try {
      const created = await api.createCart()
      localStorage.setItem(cartStorageKey, created.id)
      setCartId(created.id)
      setCart(created)
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create a cart. Please retry.')
    } finally {
      setLoading(false)
    }
  }, [])

  const load = useCallback(async (id: string) => {
    setLoading(true)
    try {
      setCart(await api.cart(id))
      setError('')
    } catch (reason) {
      localStorage.removeItem(cartStorageKey)
      setCartId(null)
      setCart(null)
      setError(reason instanceof Error ? 'Your previous cart expired. A new cart will be created.' : 'Unable to load your cart.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    if (cartId) void load(cartId)
    else void create()
  }, [cartId, create, load])

  const mutate = useCallback(async (action: () => Promise<Cart>) => {
    setLoading(true)
    setError('')
    try {
      setCart(await action())
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Cart update failed.')
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  const retry = useCallback(() => {
    if (cartId) void load(cartId)
    else void create()
  }, [cartId, create, load])

  const markAiAdded = useCallback((productId: string) => {
    setAiAddedProductIds((previous) => new Set(previous).add(productId))
  }, [])
  const clearAiAdded = useCallback((productId: string) => {
    setAiAddedProductIds((previous) => {
      const next = new Set(previous)
      next.delete(productId)
      return next
    })
  }, [])

  const itemCount = useMemo(() => cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0, [cart])
  return { cart, cartId, loading, error, itemCount, mutate, retry, aiAddedProductIds, markAiAdded, clearAiAdded }
}
