import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, cartStorageKey, type Cart } from '../../api'

export type ConfirmationSnapshot = {
  reference: string
  confirmedAt: string
  cart: Cart
  aiAddedProductIds: ReadonlySet<string>
}

const normalizeCart = (cart: Cart): Cart => ({
  ...cart,
  items: cart.items ?? [],
  total: cart.total ?? 0,
})

export function useCart() {
  const [cartId, setCartId] = useState(() => localStorage.getItem(cartStorageKey))
  const [cart, setCart] = useState<Cart | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [aiAddedProductIds, setAiAddedProductIds] = useState<Set<string>>(() => new Set())
  const [confirmationSnapshot, setConfirmationSnapshot] = useState<ConfirmationSnapshot | null>(null)
  const initialized = useRef(false)

  const create = useCallback(async () => {
    setLoading(true)
    try {
      const created = normalizeCart(await api.createCart())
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

  const confirmCart = useCallback(async () => {
    if (!cart || !cart.items.length || !cartId) {
      setError('Add at least one item before confirming a demo order.')
      return null
    }

    setLoading(true)
    setError('')
    const snapshotCart = structuredClone(cart)
    const snapshotAiAddedProductIds = new Set(aiAddedProductIds)
    try {
      for (const item of cart.items) {
        await api.removeItem(cartId, item.product.id)
      }
      const freshCart = normalizeCart(await api.createCart())
      localStorage.setItem(cartStorageKey, freshCart.id)
      setCartId(freshCart.id)
      setCart(freshCart)
      setAiAddedProductIds(new Set())
      const snapshot = {
        cart: snapshotCart,
        aiAddedProductIds: snapshotAiAddedProductIds,
        reference: `FC-${Math.floor(1000 + Math.random() * 9000)}`,
        confirmedAt: new Date().toISOString(),
      }
      setConfirmationSnapshot(snapshot)
      return snapshot
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to reset the cart. Please retry.')
      return null
    } finally {
      setLoading(false)
    }
  }, [aiAddedProductIds, cart, cartId])

  const itemCount = useMemo(() => cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0, [cart])
  return { cart, cartId, loading, error, itemCount, mutate, retry, aiAddedProductIds, markAiAdded, clearAiAdded, confirmCart, confirmationSnapshot }
}
