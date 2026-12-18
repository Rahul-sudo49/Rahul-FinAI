import { useCallback, useEffect, useRef, useState } from 'react'
import {
  LayoutDashboard, ArrowLeftRight, Target, PiggyBank, Landmark, MessageCircle, Settings as SettingsIcon, ShieldCheck,
  Bell, Search, Menu, X, Sun, Moon, RefreshCw, LogOut, WifiOff, AlertTriangle, CheckCircle2, Info
} from 'lucide-react'
import { api, setAccessToken, setUnauthorizedHandler } from './api'
import Logo from './components/Logo'
import TransactionModal from './components/TransactionModal'
import { Confirm, Toasts } from './components/ui'
import AuthScreen from './pages/AuthScreen'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Budgets from './pages/Budgets'
import Goals from './pages/Goals'
import BankAccounts from './pages/BankAccounts'
import Assistant from './pages/Assistant'
import Settings from './pages/Settings'
import Admin from './pages/Admin'
import { money } from './lib/format'

const NAV = [
  ['Dashboard', LayoutDashboard, 'dashboard'], ['Transactions', ArrowLeftRight, 'transactions'], ['Budgets', Target, 'budgets'],
  ['Goals', PiggyBank, 'goals'], ['Bank Accounts', Landmark, 'banks'], ['AI Assistant', MessageCircle, 'assistant']
]
const PAGES = [...NAV, ['Settings', null, 'settings'], ['Admin', null, 'admin']]
const SLUGS = Object.fromEntries(PAGES.map(([n, , s]) => [s, n]))
const slugOf = name => PAGES.find(([n]) => n === name)?.[2] || 'dashboard'
const EMPTY_SUMMARY = { income: 0, expenses: 0, balance: 0, count: 0, insights: [], monthly: [], categories: [] }

function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('finai-theme') || 'light')
  useEffect(() => {
    localStorage.setItem('finai-theme', theme)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme }
    apply(); media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
  return [theme, setTheme]
}

const readSession = () => {
  try { return sessionStorage.getItem('finai-access-token') ? JSON.parse(sessionStorage.getItem('finai-user') || 'null') : null } catch { return null }
}
const pageFromHash = () => SLUGS[window.location.hash.replace('#/', '')] || 'Dashboard'

export default function App() {
  const [auth, setAuth] = useState(readSession)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminChecked, setAdminChecked] = useState(false)
  const [theme, setTheme] = useTheme()
  const [page, setPageState] = useState(pageFromHash)
  const [transactions, setTransactions] = useState([])
  const [summary, setSummary] = useState(EMPTY_SUMMARY)
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)
  const [version, setVersion] = useState(0)
  const [txModal, setTxModal] = useState(null)
  const [confirmTx, setConfirmTx] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [toasts, setToasts] = useState([])
  const bellRef = useRef(null)

  const dismiss = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), [])
  const notify = useCallback((msg, kind = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t.slice(-3), { id, msg, kind }])
    setTimeout(() => dismiss(id), 4200)
  }, [dismiss])

  const setPage = useCallback(name => { setPageState(name); window.location.hash = `#/${slugOf(name)}`; setSidebarOpen(false); setBellOpen(false); window.scrollTo({ top: 0 }) }, [])
  useEffect(() => { const onHash = () => setPageState(pageFromHash()); window.addEventListener('hashchange', onHash); return () => window.removeEventListener('hashchange', onHash) }, [])
  useEffect(() => { const close = e => { if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false) }; document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close) }, [])

  const load = useCallback(async () => {
    try {
      const [tx, sum] = await Promise.all([api.transactions(), api.summary()])
      setTransactions(tx); setSummary({ ...EMPTY_SUMMARY, ...sum }); setOffline(false)
    } catch { setOffline(true) } finally { setLoading(false); setVersion(v => v + 1) }
  }, [])

  const logout = useCallback(() => {
    setAccessToken(null); sessionStorage.removeItem('finai-user')
    setAuth(null); setIsAdmin(false); setAdminChecked(false); setTransactions([]); setSummary(EMPTY_SUMMARY); setSearch(''); setLoading(true)
  }, [])

  useEffect(() => { setUnauthorizedHandler(() => { logout(); notify('Your session expired. Please sign in again.', 'warning') }) }, [logout, notify])
  useEffect(() => { if (auth) load() }, [auth?.mobileNumber])
  useEffect(() => {
    let active = true
    if (!auth) { setIsAdmin(false); setAdminChecked(true); return () => { active = false } }
    setAdminChecked(false)
    api.adminAccess().then(() => { if (active) setIsAdmin(true) })
      .catch(() => { if (active) setIsAdmin(false) })
      .finally(() => { if (active) setAdminChecked(true) })
    return () => { active = false }
  }, [auth?.mobileNumber]) // eslint-disable-line react-hooks/exhaustive-deps

  const onAuthenticated = user => {
    setAccessToken(user.accessToken, user.refreshToken)
    const profile = { fullName: user.fullName, mobileNumber: user.mobileNumber }
    sessionStorage.setItem('finai-user', JSON.stringify(profile)); setAuth(profile); setLoading(true)
  }
  const onNameChanged = fullName => { const next = { ...auth, fullName }; sessionStorage.setItem('finai-user', JSON.stringify(next)); setAuth(next) }

  const saveTx = async data => {
    try {
      if (txModal?.id) { await api.updateTransaction(txModal.id, data); notify('Transaction updated', 'success') }
      else { await api.addTransaction(data); notify('Transaction added', 'success') }
      setTxModal(null); await load()
    } catch (e) { notify(e.message, 'error') }
  }
  const categorizeTx = async (id, category, rememberMerchant) => {
    try {
      await api.categorizeTransaction(id, category, rememberMerchant)
      notify(`Category updated to ${category}.`, 'success')
      await load()
    } catch (e) { notify(e.message, 'error') }
  }
  const removeTx = async t => { try { await api.deleteTransaction(t.id); notify('Transaction deleted', 'success'); await load() } catch (e) { notify(e.message, 'error') } }
  const exportCsv = async () => {
    try {
      const blob = await api.exportTransactions()
      const url = URL.createObjectURL(blob); const a = document.createElement('a')
      a.href = url; a.download = `finai-transactions-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url)
      notify('Export downloaded', 'success')
    } catch (e) { notify(e.message, 'error') }
  }

  if (!auth) return <><AuthScreen onAuthenticated={onAuthenticated} /><Toasts toasts={toasts} dismiss={dismiss} /></>

  const alerts = (summary.insights || []).filter(i => i.type === 'warning' || i.type === 'danger')
  const alertIcon = { success: CheckCircle2, warning: AlertTriangle, danger: AlertTriangle, info: Info }
  const resolved = theme === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme
  const bump = () => setVersion(v => v + 1)

  const content = loading ? <div className="loading"><RefreshCw className="spin" size={18} /> Loading your finances…</div>
    : page === 'Dashboard' ? <Dashboard summary={summary} transactions={transactions} version={version} userName={auth.fullName} onAdd={() => setTxModal({})} setPage={setPage} />
    : page === 'Transactions' ? <Transactions transactions={transactions} search={search} setSearch={setSearch} onAdd={() => setTxModal({})} onEdit={t => setTxModal(t)} onDelete={t => setConfirmTx(t)} onExport={exportCsv} onCategorize={categorizeTx} />
    : page === 'Budgets' ? <Budgets version={version} notify={notify} onChanged={load} />
    : page === 'Goals' ? <Goals version={version} notify={notify} onChanged={bump} />
    : page === 'Bank Accounts' ? <BankAccounts notify={notify} onImported={load} />
    : page === 'Settings' ? <Settings auth={auth} theme={theme} setTheme={setTheme} notify={notify} onNameChanged={onNameChanged} onExport={exportCsv} onLogout={logout} />
    : page === 'Admin' ? (isAdmin && adminChecked ? <Admin /> : <Dashboard summary={summary} transactions={transactions} version={version} userName={auth.fullName} onAdd={() => setTxModal({})} setPage={setPage} />)
    : <Assistant userName={auth.fullName} />

  return <div className="shell">
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="brand"><Logo /><div><b>FinAI</b><small>PERSONAL FINANCE</small></div><button className="icon-btn mobile-only" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <nav>
        <div className="nav-caption">WORKSPACE</div>
        {NAV.map(([name, Icon]) => <button key={name} className={`nav-link ${page === name ? 'active' : ''}`} onClick={() => setPage(name)}><Icon size={18} />{name}</button>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="nav-caption">ACCOUNT</div>
      <button className={`nav-link ${page === 'Settings' ? 'active' : ''}`} onClick={() => setPage('Settings')}><SettingsIcon size={18} />Settings</button>
      {isAdmin && adminChecked && <button className={`nav-link ${page === 'Admin' ? 'active' : ''}`} onClick={() => setPage('Admin')}><ShieldCheck size={18} />Admin</button>}
      <div className="user-card">
        <div className="avatar">{(auth.fullName || 'U').trim().charAt(0).toUpperCase()}</div>
        <div className="user-meta"><b>{auth.fullName}</b><small>{auth.mobileNumber}</small></div>
        <button className="icon-btn" onClick={logout} title="Log out" aria-label="Log out"><LogOut size={16} /></button>
      </div>
    </aside>
    {sidebarOpen && <div className="scrim" onClick={() => setSidebarOpen(false)} />}

    <main className="main">
      <header className="topbar">
        <button className="icon-btn mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <div className="search"><Search size={16} /><input value={search} placeholder="Search transactions…" aria-label="Search transactions"
          onChange={e => { setSearch(e.target.value); if (page !== 'Transactions') setPage('Transactions') }} /></div>
        <div className="top-actions">
          <button className="icon-btn" onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')} title="Toggle theme" aria-label="Toggle theme">{resolved === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
          <div className="bell-wrap" ref={bellRef}>
            <button className="icon-btn" onClick={() => setBellOpen(o => !o)} aria-label="Notifications"><Bell size={18} />{alerts.length > 0 && <span className="badge">{alerts.length}</span>}</button>
            {bellOpen && <div className="popover"><div className="popover-head"><b>Notifications</b><small>{alerts.length ? `${alerts.length} need attention` : 'All clear'}</small></div>
              {(alerts.length ? alerts : (summary.insights || []).slice(0, 3)).map((i, idx) => { const Icon = alertIcon[i.type] || Info; return <div key={idx} className={`insight ${i.type}`}><Icon size={16} /><div><b>{i.title}</b><p>{i.text}</p></div></div> })}
              {!(summary.insights || []).length && <p className="muted pad">Nothing yet. Add transactions to get insights.</p>}</div>}
          </div>
          <div className="top-balance"><small>Balance</small><b>{money(summary.balance)}</b></div>
        </div>
      </header>

      <section className="content">
        {offline && <div className="banner"><WifiOff size={17} /><span>Can’t reach the FinAI backend. Start Spring Boot on port 8080, then retry.</span><button className="btn ghost sm" onClick={load}><RefreshCw size={14} /> Retry</button></div>}
        {content}
      </section>
    </main>

    {txModal && <TransactionModal initial={txModal.id ? txModal : null} onClose={() => setTxModal(null)} onSave={saveTx} />}
    {confirmTx && <Confirm title="Delete transaction?" text={`Remove “${confirmTx.title}”? This cannot be undone.`} onConfirm={() => removeTx(confirmTx)} onClose={() => setConfirmTx(null)} />}
    <Toasts toasts={toasts} dismiss={dismiss} />
  </div>
}
