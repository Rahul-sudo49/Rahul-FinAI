import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react'
import { api } from '../api'

export default function Admin() {
  const [data, setData] = useState({ totalUsers: 0, users: [] })
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const result = await api.adminUsers()
      setData({ totalUsers: result.totalUsers ?? 0, users: result.users ?? [] })
    } catch (err) {
      setError(err.message || 'Unable to load registered users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filteredUsers = useMemo(() => {
    const value = query.trim().toLowerCase()
    if (!value) return data.users
    return data.users.filter(user =>
      [user.fullName, user.emailMasked, user.mobileMasked, user.status]
        .some(field => String(field ?? '').toLowerCase().includes(value))
    )
  }, [data.users, query])

  return (
    <div className="admin-page">
      <div className="page-heading admin-heading">
        <div>
          <span className="eyebrow">FINAI ADMINISTRATION</span>
          <h1>Registered users</h1>
          <p className="muted">Review accounts registered in FinAI. Contact details are masked for privacy.</p>
        </div>
        <button className="btn ghost" onClick={load} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      <div className="admin-summary-grid">
        <div className="admin-summary-card">
          <span className="admin-summary-icon"><Users size={19} /></span>
          <div><small>Total registered users</small><strong>{loading ? '—' : data.totalUsers}</strong></div>
        </div>
        <div className="admin-summary-card">
          <span className="admin-summary-icon"><ShieldCheck size={19} /></span>
          <div><small>Access</small><strong>Owner only</strong></div>
        </div>
      </div>

      <section className="panel admin-users-panel">
        <div className="admin-toolbar">
          <div><h2>User directory</h2><p className="muted">{filteredUsers.length} of {data.totalUsers} accounts</p></div>
          <label className="admin-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search users…" /></label>
        </div>

        {error && <div className="banner admin-error">{error}</div>}
        {loading ? <div className="loading"><RefreshCw className="spin" size={18} /> Loading registered users…</div>
          : filteredUsers.length === 0 ? <div className="empty"><div className="empty-icon"><Users size={22} /></div><b>No users found</b><p>{query ? 'Try a different search.' : 'Registered accounts will appear here.'}</p></div>
          : <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Status</th><th><CalendarClock size={14} /> Registered</th><th>Last login</th></tr></thead>
                <tbody>{filteredUsers.map(user => (
                  <tr key={user.id}>
                    <td data-label="Name"><b>{user.fullName}</b></td>
                    <td data-label="Email">{user.emailMasked}</td>
                    <td data-label="Mobile">{user.mobileMasked}</td>
                    <td data-label="Status"><span className={`admin-status ${String(user.status).toLowerCase()}`}>{user.status}</span></td>
                    <td data-label="Registered">{user.registeredAt ? new Date(user.registeredAt).toLocaleString() : '—'}</td>
                    <td data-label="Last login">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>}
      </section>
      <p className="admin-privacy-note">MPINs, OTPs, authentication tokens and financial transactions are not displayed in this dashboard.</p>
    </div>
  )
}
