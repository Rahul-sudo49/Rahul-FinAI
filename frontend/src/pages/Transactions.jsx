import { useMemo, useState } from 'react'
import { Plus, Download, Search, X, Check } from 'lucide-react'
import { PageHeading, Panel } from '../components/ui'
import TransactionList from '../components/TransactionList'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../lib/categories'
import { money } from '../lib/format'

export default function Transactions({ transactions, search, setSearch, onAdd, onEdit, onDelete, onExport, onCategorize }) {
  const [type, setType] = useState('ALL')
  const [category, setCategory] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [categoryChoices, setCategoryChoices] = useState({})
  const [rememberChoices, setRememberChoices] = useState({})

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return transactions.filter(t =>
      (type === 'ALL' || t.type === type) &&
      (!category || t.category === category) &&
      (!needle || (t.title || '').toLowerCase().includes(needle) || (t.category || '').toLowerCase().includes(needle) || (t.merchantName || '').toLowerCase().includes(needle)) &&
      (!from || t.date >= from) && (!to || t.date <= to))
  }, [transactions, search, type, category, from, to])

  const needsReview = transactions.filter(t => t.category === 'Unclassified' || t.categorySource === 'UNKNOWN')
  const income = filtered.filter(t => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0)
  const expense = filtered.filter(t => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0)
  const active = search || type !== 'ALL' || category || from || to
  const clear = () => { setSearch(''); setType('ALL'); setCategory(''); setFrom(''); setTo('') }

  const saveCategory = async transaction => {
    const chosen = categoryChoices[transaction.id] || 'Other'
    await onCategorize(transaction.id, chosen, rememberChoices[transaction.id] !== false)
    setCategoryChoices(old => { const next = { ...old }; delete next[transaction.id]; return next })
  }

  return <>
    <PageHeading eyebrow="MONEY ACTIVITY" title="Transactions" subtitle="Review manual and imported transactions in one place."
      action={<div className="btn-row"><button className="btn ghost" onClick={onExport}><Download size={16} /> Export CSV</button><button className="btn primary" onClick={onAdd}><Plus size={17} /> Add</button></div>} />

    {needsReview.length > 0 && <Panel title="Needs your category" subtitle="New or unclear merchants are not guessed. Confirm a category to teach FinAI your preference." action={<span className="status">{needsReview.length} to review</span>}>
      <div className="review-list">{needsReview.map(t => <div className="review-row" key={t.id}>
        <div className="review-copy"><b>{t.merchantName || t.title}</b><small>{t.description || t.title} · {money(t.amount)}</small></div>
        <select className="select" value={categoryChoices[t.id] || 'Groceries'} onChange={e => setCategoryChoices(old => ({ ...old, [t.id]: e.target.value }))}>
          {[...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
        </select>
        <label className="remember-choice"><input type="checkbox" checked={rememberChoices[t.id] !== false} onChange={e => setRememberChoices(old => ({ ...old, [t.id]: e.target.checked }))}/> Remember merchant</label>
        <button className="btn primary sm" onClick={() => saveCategory(t)}><Check size={14}/> Save category</button>
      </div>)}</div>
    </Panel>}

    <Panel>
      <div className="filters">
        <div className="input-wrap grow"><Search size={16} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title, merchant or category" /></div>
        <div className="segmented small">{[['ALL', 'All'], ['INCOME', 'Income'], ['EXPENSE', 'Expenses']].map(([v, l]) => <button key={v} className={type === v ? 'on' : ''} onClick={() => setType(v)}>{l}</button>)}</div>
        <select className="select" value={category} onChange={e => setCategory(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {[...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, {name:'Unclassified'}].map(c => <option key={c.name}>{c.name}</option>)}
        </select>
        <input className="select" type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="From date" />
        <input className="select" type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="To date" />
        {active && <button className="btn ghost sm" onClick={clear}><X size={14} /> Clear</button>}
      </div>
      <div className="totals-bar">
        <span><b>{filtered.length}</b> {filtered.length === 1 ? 'transaction' : 'transactions'}</span>
        <span className="positive">+{money(income)}</span><span className="negative">−{money(expense)}</span>
        <span className="net">Net <b>{money(income - expense)}</b></span>
      </div>
      <TransactionList transactions={filtered} onEdit={onEdit} onDelete={onDelete} emptyText={active ? 'No transactions match your filters.' : undefined} />
    </Panel>
  </>
}
