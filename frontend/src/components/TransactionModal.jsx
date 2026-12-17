import { useState } from 'react'
import { Modal } from './ui'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../lib/categories'
import { todayISO } from '../lib/format'

export default function TransactionModal({ initial, onClose, onSave }) {
  const [type, setType] = useState(initial?.type || 'EXPENSE')
  const [title, setTitle] = useState(initial?.title || '')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category || 'Food')
  const [date, setDate] = useState(initial?.date || todayISO())
  const [saving, setSaving] = useState(false)
  const cats = type === 'EXPENSE' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES

  const switchType = t => { setType(t); setCategory(t === 'EXPENSE' ? 'Food' : 'Salary') }
  const submit = async e => {
    e.preventDefault()
    if (!title.trim() || Number(amount) <= 0) return
    setSaving(true)
    try { await onSave({ title: title.trim(), amount: Number(amount), type, category, date }) } finally { setSaving(false) }
  }

  return <Modal title={initial ? 'Edit transaction' : 'Add transaction'} eyebrow={initial ? 'UPDATE RECORD' : 'NEW RECORD'} onClose={onClose}>
    <form onSubmit={submit} className="form">
      <div className="segmented" role="tablist">
        <button type="button" className={type === 'EXPENSE' ? 'on expense' : ''} onClick={() => switchType('EXPENSE')}>Expense</button>
        <button type="button" className={type === 'INCOME' ? 'on income' : ''} onClick={() => switchType('INCOME')}>Income</button>
      </div>
      <label className="field"><span className="field-label">Title</span><div className="input-wrap"><input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Grocery shopping" maxLength={120} required /></div></label>
      <div className="grid-2">
        <label className="field"><span className="field-label">Amount (₹)</span><div className="input-wrap"><input type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" required /></div></label>
        <label className="field"><span className="field-label">Date</span><div className="input-wrap"><input type="date" value={date} onChange={e => setDate(e.target.value)} required /></div></label>
      </div>
      <div className="field"><span className="field-label">Category</span>
        <div className="chip-grid">{cats.map(c => { const Icon = c.icon; return <button type="button" key={c.name} className={`chip ${category === c.name ? 'on' : ''}`} onClick={() => setCategory(c.name)}><Icon size={15} style={{ color: c.color }} />{c.name}</button> })}</div></div>
      <div className="modal-actions"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={saving}>{saving ? 'Saving…' : initial ? 'Save changes' : 'Add transaction'}</button></div>
    </form>
  </Modal>
}
