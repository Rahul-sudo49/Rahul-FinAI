import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, PiggyBank, CalendarDays, PartyPopper } from 'lucide-react'
import { api } from '../api'
import { PageHeading, Panel, Progress, Empty, Modal, Confirm } from '../components/ui'
import { money, fmtDate, daysUntil } from '../lib/format'

function GoalModal({ goal, onClose, onSave }) {
  const [name, setName] = useState(goal?.name || '')
  const [target, setTarget] = useState(goal ? String(goal.targetAmount) : '')
  const [saved, setSaved] = useState(goal ? String(goal.savedAmount) : '')
  const [date, setDate] = useState(goal?.targetDate || '')
  const [saving, setSaving] = useState(false)
  const submit = async e => {
    e.preventDefault(); setSaving(true)
    try { await onSave({ name: name.trim(), targetAmount: Number(target), savedAmount: saved === '' ? 0 : Number(saved), targetDate: date || null }) } finally { setSaving(false) }
  }
  return <Modal title={goal ? 'Edit goal' : 'New savings goal'} eyebrow="SAVINGS GOAL" onClose={onClose}>
    <form className="form" onSubmit={submit}>
      <label className="field"><span className="field-label">Goal name</span><div className="input-wrap"><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Goa trip, Emergency fund" maxLength={80} required /></div></label>
      <div className="grid-2">
        <label className="field"><span className="field-label">Target (₹)</span><div className="input-wrap"><input type="number" min="1" value={target} onChange={e => setTarget(e.target.value)} required /></div></label>
        <label className="field"><span className="field-label">Saved so far (₹)</span><div className="input-wrap"><input type="number" min="0" value={saved} onChange={e => setSaved(e.target.value)} placeholder="0" disabled={!!goal} title={goal ? 'Use “Add money” to change the saved amount' : ''} /></div></label>
      </div>
      <label className="field"><span className="field-label">Target date (optional)</span><div className="input-wrap"><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div></label>
      <div className="modal-actions"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save goal'}</button></div>
    </form>
  </Modal>
}

function ContributeModal({ goal, onClose, onSave }) {
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState('add')
  const [saving, setSaving] = useState(false)
  const remaining = Number(goal.targetAmount) - Number(goal.savedAmount)
  const submit = async e => { e.preventDefault(); setSaving(true); try { await onSave(mode === 'add' ? Number(amount) : -Number(amount)) } finally { setSaving(false) } }
  return <Modal title={goal.name} eyebrow="UPDATE SAVINGS" onClose={onClose} width={400}>
    <form className="form" onSubmit={submit}>
      <div className="segmented"><button type="button" className={mode === 'add' ? 'on income' : ''} onClick={() => setMode('add')}>Add money</button><button type="button" className={mode === 'remove' ? 'on expense' : ''} onClick={() => setMode('remove')}>Withdraw</button></div>
      <label className="field"><span className="field-label">Amount (₹)</span><div className="input-wrap"><input type="number" min="1" step="1" value={amount} onChange={e => setAmount(e.target.value)} required autoFocus /></div></label>
      <p className="hint">{money(goal.savedAmount)} saved · {money(remaining)} to go</p>
      <div className="modal-actions"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={saving}>{saving ? 'Saving…' : mode === 'add' ? 'Add to goal' : 'Withdraw'}</button></div>
    </form>
  </Modal>
}

export default function Goals({ version, notify, onChanged }) {
  const [goals, setGoals] = useState(null)
  const [modal, setModal] = useState(null)
  const [fund, setFund] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const load = () => api.goals().then(setGoals).catch(e => { setGoals([]); notify(e.message, 'error') })
  useEffect(() => { load() }, [version]) // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (fn, ok) => { try { await fn(); notify(ok, 'success'); setModal(null); setFund(null); await load(); onChanged?.() } catch (e) { notify(e.message, 'error') } }

  return <>
    <PageHeading eyebrow="DREAM BIG" title="Savings goals" subtitle="Give your money a purpose and watch progress build up."
      action={<button className="btn primary" onClick={() => setModal({})}><Plus size={17} /> New goal</button>} />
    {goals === null ? <div className="loading">Loading goals…</div> : goals.length === 0 ?
      <Panel><Empty icon={PiggyBank} title="No goals yet" text="Start with something small — a trip, a gadget or an emergency fund." action={<button className="btn primary" onClick={() => setModal({})}><Plus size={16} /> Create a goal</button>} /></Panel> :
      <div className="card-grid">{goals.map(g => {
        const pct = Number(g.targetAmount) ? Number(g.savedAmount) / Number(g.targetAmount) * 100 : 0
        const done = pct >= 100; const d = daysUntil(g.targetDate)
        return <div className={`panel goal-card ${done ? 'done' : ''}`} key={g.id}>
          <div className="budget-top">
            <div className="ring" style={{ '--p': Math.min(pct, 100) }}><span>{Math.round(pct)}%</span></div>
            <div><h3>{g.name}</h3><small className="muted">{done ? <><PartyPopper size={13} /> Goal reached!</> : g.targetDate ? <><CalendarDays size={13} /> {fmtDate(g.targetDate)}{d !== null && ` · ${d >= 0 ? `${d} days left` : 'past target'}`}</> : 'No deadline'}</small></div>
            <div className="row-actions always"><button className="icon-btn" onClick={() => setModal(g)} aria-label={`Edit ${g.name}`}><Pencil size={15} /></button><button className="icon-btn danger" onClick={() => setConfirm(g)} aria-label={`Delete ${g.name}`}><Trash2 size={15} /></button></div>
          </div>
          <h2>{money(g.savedAmount)} <small>of {money(g.targetAmount)}</small></h2>
          <Progress percent={pct} tone={done ? 'success' : ''} />
          <button className="btn soft block" onClick={() => setFund(g)}>Add or withdraw money</button>
        </div>
      })}</div>}

    {modal && <GoalModal goal={modal.id ? modal : null} onClose={() => setModal(null)}
      onSave={d => run(() => modal.id ? api.updateGoal(modal.id, d) : api.addGoal(d), modal.id ? 'Goal updated' : 'Goal created')} />}
    {fund && <ContributeModal goal={fund} onClose={() => setFund(null)} onSave={amount => run(() => api.contributeGoal(fund.id, amount), 'Savings updated')} />}
    {confirm && <Confirm title="Delete goal?" text={`Remove “${confirm.name}”? This cannot be undone.`} onConfirm={() => run(() => api.deleteGoal(confirm.id), 'Goal deleted')} onClose={() => setConfirm(null)} />}
  </>
}
