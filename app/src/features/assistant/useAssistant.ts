import { useCallback, useState } from 'react'
import { api, type AssistantResponse, type Cart, type Recommendation } from '../../api'

export function useAssistant(cartId: string | null, mutateCart: (action: () => Promise<Cart>) => Promise<boolean>, markAiAdded: (productId: string) => void) {
  const [responses, setResponses] = useState<AssistantResponse[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Record<string, string[]>>({})
  const [conversationId] = useState<string>()

  const send = useCallback(async () => {
    const trimmed = message.trim()
    if (!cartId || !trimmed || trimmed.length > 2000) return false
    setLoading(true)
    setError('')
    try {
      const response = await api.chat({ cartId, conversationId, message: trimmed })
      setResponses((previous) => [...previous, response])
      setSelected((previous) => ({ ...previous, [response.requestId]: response.recommendations.map((item) => item.productId) }))
      setMessage('')
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Assistant request failed.')
      return false
    } finally {
      setLoading(false)
    }
  }, [cartId, conversationId, message])

  const toggle = (requestId: string, productId: string) => {
    setSelected((previous) => {
      const current = previous[requestId] ?? []
      return { ...previous, [requestId]: current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId] }
    })
  }
  const selectAll = (response: AssistantResponse) => setSelected((previous) => ({ ...previous, [response.requestId]: response.recommendations.map((item) => item.productId) }))
  const unselectAll = (requestId: string) => setSelected((previous) => ({ ...previous, [requestId]: [] }))

  const addSelected = useCallback(async (response: AssistantResponse) => {
    if (!cartId) return
    const ids = new Set(selected[response.requestId] ?? [])
    const recommendations = response.recommendations.filter((item) => ids.has(item.productId))
    const failures: string[] = []
    for (const recommendation of recommendations) {
      try {
        if (await mutateCart(() => api.addItem(cartId, recommendation.productId, recommendation.quantity))) markAiAdded(recommendation.productId)
        else failures.push(recommendation.name)
      } catch {
        failures.push(recommendation.name)
      }
    }
    if (failures.length) setError(`Could not add: ${failures.join(', ')}. Other recommendations were added.`)
    else setSelected((previous) => ({ ...previous, [response.requestId]: [] }))
  }, [cartId, markAiAdded, mutateCart, selected])

  const addRecommendation = (recommendation: Recommendation) => {
    if (cartId) void mutateCart(() => api.addItem(cartId, recommendation.productId, recommendation.quantity)).then((success) => {
      if (success) markAiAdded(recommendation.productId)
    })
  }
  return { responses, message, setMessage, loading, error, setError, selected, send, toggle, selectAll, unselectAll, addSelected, addRecommendation }
}
