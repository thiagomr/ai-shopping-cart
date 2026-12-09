import { useEffect, useState } from 'react'
import { api, type AdminRunsResponse } from '../../api'

const pageSize = 10
const formatDate = (value: string) => new Date(value).toLocaleString()
const initialDates = () => {
  const today = new Date()
  const to = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
  const from = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 6))
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) }
}

export function AdminPanel() {
  const [dates, setDates] = useState(initialDates)
  const [page, setPage] = useState(1)
  const [data, setData] = useState<AdminRunsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    void api.adminRuns({ ...dates, page, pageSize }).then((result) => {
      if (active) setData(result)
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load admin operations')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [dates, page])

  const updateDate = (field: 'from' | 'to', value: string) => {
    setDates((current) => ({ ...current, [field]: value }))
    setPage(1)
  }

  return <section className="page-layout admin-page">
    <div className="page-heading"><p className="eyebrow">Management</p><h1>AI operations.</h1><p>Review assistant activity, measured usage, and known costs across the selected UTC date range.</p></div>
    <div className="admin-filters panel" aria-label="Admin filters">
      <label>From (UTC)<input type="date" value={dates.from} onChange={(event) => updateDate('from', event.target.value)} /></label>
      <label>To (UTC)<input type="date" value={dates.to} onChange={(event) => updateDate('to', event.target.value)} /></label>
    </div>
    {loading && <p className="status" role="status">Loading AI operations...</p>}
    {error && <div className="notice error" role="alert">{error}</div>}
    {!loading && !error && data && <><div className="admin-summary" aria-label="AI summary">
      <div className="panel"><strong>{data.summary.totalRuns}</strong><span>Requests</span></div>
      <div className="panel"><strong>{data.summary.successfulRuns}</strong><span>Successful</span></div>
      <div className="panel"><strong>{data.summary.failedRuns}</strong><span>Failed</span></div>
      <div className="panel"><strong>${data.summary.knownCostUsd.toFixed(4)}</strong><span>Known cost</span></div>
    </div>
    {data.items.length === 0 ? <p className="empty">No assistant operations were recorded in this date range.</p> : <div className="admin-table-wrap"><table className="admin-table"><caption className="sr-only">Assistant operation history</caption><thead><tr><th>Timestamp</th><th>Request</th><th>Model</th><th>Status</th><th>Latency</th><th>Tools</th><th>Tokens</th><th>Cost</th></tr></thead><tbody>{data.items.map((run) => <tr key={run.id}><td>{formatDate(run.createdAt)}</td><td><code>{run.requestId}</code>{run.error && <small className="admin-error">{run.error}</small>}</td><td>{run.model}</td><td><span className={`run-status ${run.status}`}>{run.status}</span></td><td>{run.latencyMs} ms</td><td>{run.toolCallsCount}</td><td>{run.inputTokens ?? '—'} / {run.outputTokens ?? '—'}</td><td>{run.costStatus === 'known' && run.costUsd !== null ? `$${Number(run.costUsd).toFixed(4)}` : 'Unknown'}</td></tr>)}</tbody></table></div>}
    <div className="admin-pagination"><span>Page {data.pagination.page} of {Math.max(data.pagination.totalPages, 1)} ({data.pagination.total} total)</span><div><button className="primary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="primary" disabled={page >= data.pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</button></div></div></>}
  </section>
}
