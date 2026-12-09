import { useCallback, useEffect, useState } from 'react'
import { api, type Product } from '../../api'

export type CatalogFilters = {
  query: string
  category: string
  diet: string
  maxPrice: string
  inStockOnly: boolean
}

export function useCatalog(filters: CatalogFilters) {
  const { query, category, diet, maxPrice, inStockOnly } = filters
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setProducts(await api.products({ query, category, diet, maxPrice, inStockOnly }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load products.')
    } finally {
      setLoading(false)
    }
  }, [category, diet, inStockOnly, maxPrice, query])

  useEffect(() => { void load() }, [load])

  return { products, loading, error, reload: load }
}
