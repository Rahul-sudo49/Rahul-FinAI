import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Target } from 'lucide-react'
import { api } from '../api'
import { PageHeading, Panel, Progress, Empty, Modal, Confirm } from '../components/ui'
import { EXPENSE_CATEGORIES, categoryMeta } from '../lib/categories'
import { money } from '../lib/format'

function BudgetModal({ budget, taken, onClose, onSave }) {
  const options = EXPENSE_CATEGORIES.filter(c => budget || !taken.includes(c.name.toLowerCase()))
  const [category, setCategory] = useState(budget?.category || options[0]?.name || '')
  const [limit, setLimit] = useState(budget ? String(budget.monthlyLimit) : '')
  const [saving, setSaving] = useState(false)
  const submit = async e => { e.preventDefault(); setSaving(true); try { await onSave(category, Number(limit)) } finally { setSaving(false) } }
  return <Modal title={budget ? `Edit ${budget.category} budget` : 'New budget'} eyebrow="MONTHLY LIMIT" onClose={onClose}>
    <form className="form" onSubmit={submit}>
      {!budget && <div className="field"><span className="field-label">Category</span>
        <div className="chip-grid">{options.map(c => { const Icon = c.icon; return <button type="button" key={c.name} className={`chip ${category === c.name ? 'on' : ''}`} onClick={() => setCategory(c.name)}><Icon size={15} style={{ color: c.color }} />{c.name}</button> })}</div></div>}
      <label className="field"><span className="field-label">Monthly limit (₹)</span><div className="input-wrap"><input type="number" min="1" step="1" value={limit} onChange={e => setLimit(e.target.value)} placeholder="e.g. 8000" required autoFocus /></div></label>
      <div className="modal-actions"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={saving || !category}>{saving ? 'Saving…' : 'Save budget'}</button></div>
    </form>
  </Modal>
}

export default function Budgets({ version, notify, onChanged }) {
  const [budgets, setBudgets] = useState(null)
  const [modal, setModal] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const load = () => api.budgets().then(setBudgets).catch(e => { setBudgets([]); notify(e.message, 'error') })
  useEffect(() => { load() }, [version]) // eslint-disable-line react-hooks/exhaustive-deps

  const totals = useMemo(() => {
    const list = budgets || []
    const limit = list.reduce((s, b) => s + Number(b.monthlyLimit), 0)
    const spent = list.reduce((s, b) => s + Number(b.spent), 0)
    return { limit, spent, pct: limit ? spent / limit * 100 : 0 }
  }, [budgets])

  const save = async (category, limit) => {
    try { await api.saveBudget(category, limit); notify('Budget saved', 'success'); setModal(null); await load(); onChanged?.() } catch (e) { notify(e.message, 'error') }
  }
  const remove = async b => { try { await api.deleteBudget(b.id); notify('Budget deleted', 'success'); await load(); onChanged?.() } catch (e) { notify(e.message, 'error') } }

  return <>
    <PageHeading eyebrow="PLAN WITH PURPOSE" title="Monthly budgets" subtitle="Set limits per category. Spending updates automatically from your transactions."
      action={<button className="btn primary" onClick={() => setModal({})}><Plus size={17} /> New budget</button>} />

    {budgets === null ? <div className="loading">Loading budgets…</div> : budgets.length === 0 ?
      <Panel><Empty icon={Target} title="No budgets yet" text="Pick a category you spend on often and give it a monthly limit." action={<button className="btn primary" onClick={() => setModal({})}><Plus size={16} /> Create your first budget</button>} /></Panel> : <>
      <div className="panel budget-summary">
        <div><span className="eyebrow">TOTAL ACROSS BUDGETS</span><h2>{money(totals.spent)} <small>of {money(totals.limit)}</small></h2></div>
        <div className="grow"><Progress percent={totals.pct} tone={totals.pct >= 100 ? 'danger' : totals.pct >= 80 ? 'warn' : ''} /><small className="muted">{Math.round(totals.pct)}% used · {money(Math.max(totals.limit - totals.spent, 0))} left</small></div>
      </div>
      <div className="card-grid">{budgets.map(b => {
        const meta = categoryMeta(b.category); const Icon = meta.icon
        const tone = b.percent >= 100 ? 'danger' : b.percent >= 80 ? 'warn' : ''
        return <div className="panel budget-card" key={b.id}>
          <div className="budget-top"><div className="tx-icon" style={{ '--c': meta.color }}><Icon size={18} /></div><div><h3>{b.category}</h3><small className="muted">{tone === 'danger' ? 'Over budget' : tone === 'warn' ? 'Nearly used' : 'On track'}</small></div>
            <div className="row-actions always"><button className="icon-btn" onClick={() => setModal(b)} aria-label={`Edit ${b.category}`}><Pencil size={15} /></button><button className="icon-btn danger" onClick={() => setConfirm(b)} aria-label={`Delete ${b.category}`}><Trash2 size={15} /></button></div></div>
          <h2>{money(b.spent)} <small>of {money(b.monthlyLimit)}</small></h2>
          <Progress percent={b.percent} tone={tone} color={!tone ? meta.color : undefined} />
          <div className="budget-foot"><span>{Math.round(b.percent)}% used</span><span>{money(b.remaining)} left</span></div>
        </div>
      })}</div>
    </>}

    {modal && <BudgetModal budget={modal.id ? modal : null} taken={(budgets || []).map(b => b.category.toLowerCase())} onClose={() => setModal(null)} onSave={save} />}
    {confirm && <Confirm title="Delete budget?" text={`Remove the ${confirm.category} budget? Your transactions are not affected.`} onConfirm={() => remove(confirm)} onClose={() => setConfirm(null)} />}
  </>
}
