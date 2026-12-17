import { useEffect, useState } from 'react'
import { Landmark, ShieldCheck, LockKeyhole, RefreshCw, ArrowUpRight, DownloadCloud, Database } from 'lucide-react'
import { api } from '../api'
import { PageHeading, Panel, Empty } from '../components/ui'
import { fmtDate } from '../lib/format'

export default function BankAccounts({ notify, onImported }) {
  const [accounts, setAccounts] = useState([])
  const [banks, setBanks] = useState([])
  const [selected, setSelected] = useState('')
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [importingId, setImportingId] = useState(null)

  const load = async () => {
    try {
      const [a, b] = await Promise.all([api.bankAccounts(), api.demoBanks()])
      setAccounts(a); setBanks(b)
    } catch (e) { notify(e.message || 'Could not load bank accounts.', 'error') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const connect = async e => {
    e.preventDefault()
    if (!selected) return notify('Please choose a demo bank.', 'warning')
    if (!consent) return notify('Please accept the demo consent to continue.', 'warning')
    setSaving(true)
    try {
      await api.connectDemoBank(selected, consent)
      notify(`${selected} connected. This is a simulated account.`, 'success')
      setSelected(''); setConsent(false); await load()
    } catch (err) { notify(err.message, 'error') } finally { setSaving(false) }
  }

  const importTransactions = async account => {
    setImportingId(account.id)
    try {
      const result = await api.importSandboxTransactions(account.id)
      notify(`${result.message} Imported ${result.imported}; skipped duplicates ${result.skippedDuplicates}.`, 'success')
      await load()
      await onImported?.()
    } catch (e) { notify(e.message, 'error') }
    finally { setImportingId(null) }
  }

  const disconnect = async id => {
    try { await api.disconnectBank(id); notify('Account disconnected.', 'success'); await load() }
    catch (e) { notify(e.message, 'error') }
  }

  return <>
    <PageHeading eyebrow="CONNECTED FINANCES" title="Bank accounts" subtitle="Connect a local sandbox bank and import sample transactions safely." />
    <Panel className="bank-hero">
      <div className="bank-icon"><Landmark size={26} /></div>
      <div className="grow">
        <h3>Connect a demo bank</h3>
        <p className="muted">Sandbox only: FinAI creates a simulated account and sample ledger. No real bank is contacted and no real financial data is retrieved.</p>
        <div className="pill-row"><span className="pill"><ShieldCheck size={14} /> Consent required</span><span className="pill"><LockKeyhole size={14} /> No passwords stored</span></div>
        <form onSubmit={connect} className="form bank-form">
          <label className="field"><span className="field-label">Test bank</span>
            <select className="select" value={selected} onChange={e => setSelected(e.target.value)} disabled={loading || saving}>
              <option value="">Choose a demo bank</option>{banks.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}</select></label>
          <label className="check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /><span><b>I understand this is a simulated connection</b><small>Sample data will be added only after I choose to import it.</small></span></label>
          <button className="btn primary" disabled={saving || loading}>{saving ? 'Connecting…' : 'Connect demo bank'} <ArrowUpRight size={16} /></button>
        </form>
      </div>
    </Panel>

    <Panel title="Your accounts" subtitle="Import the same sample dataset more than once safely; duplicate rows are skipped." action={<button className="link-btn" onClick={load}><RefreshCw size={14} /> Refresh</button>}>
      {loading ? <div className="loading">Loading…</div> : accounts.length === 0 ? <Empty icon={Landmark} title="No accounts connected" text="Connect a demo bank above to see it here." /> :
        <div className="tx-list">{accounts.map(a => <div className="tx-row bank-account-row" key={a.id}>
          <div className="tx-icon" style={{ '--c': '#16345C' }}><Landmark size={18} /></div>
          <div className="tx-info"><b>{a.bankName}</b><small>{a.accountType} · {a.maskedAccountNumber} · connected {fmtDate(a.connectedAt?.slice(0, 10))}</small></div>
          <span className={`status ${a.status === 'CONNECTED' ? 'ok' : ''}`}>{a.status}</span>
          {a.status === 'CONNECTED' && <button className="btn primary sm" disabled={importingId === a.id} onClick={() => importTransactions(a)}><DownloadCloud size={14}/>{importingId === a.id ? 'Importing…' : 'Import samples'}</button>}
          {a.status === 'CONNECTED' && <button className="btn ghost sm" onClick={() => disconnect(a.id)}>Disconnect</button>}
        </div>)}</div>}
    </Panel>

    <Panel title="Sandbox import" subtitle="What the sample importer demonstrates">
      <div className="feature-grid">
        <div className="feature-tile"><Database size={18}/><b>Idempotent imports</b><small>Repeated imports skip previously imported external transaction IDs.</small></div>
        <div className="feature-tile"><ShieldCheck size={18}/><b>User isolation</b><small>Each import is tied to the authenticated user's own bank account.</small></div>
        <div className="feature-tile"><ArrowUpRight size={18}/><b>Merchant learning</b><small>Unclear local merchants can be categorized and remembered by that user.</small></div>
      </div>
      <p className="hint"><LockKeyhole size={14}/> This sandbox uses fictional sample transactions. It is not a bank feed or Account Aggregator connection.</p>
    </Panel>

    <Panel title="Going live with real banks" subtitle="Account Aggregator integration is a separate, approved provider integration">
      <ol className="steps">
        <li><b>Choose an integration route</b><span>Work with an eligible regulated FIU or authorised technology partner.</span></li>
        <li><b>Complete provider onboarding</b><span>Implement consent, notifications, data fetch and encryption according to provider specifications.</span></li>
        <li><b>Test in the provider’s UAT</b><span>Use official test credentials and data supplied by the partner.</span></li>
        <li><b>Obtain production approval</b><span>Only then enable real customer consent and bank-data access.</span></li>
      </ol>
      <p className="hint"><LockKeyhole size={14} /> Never enter bank passwords, UPI PINs, CVVs or OTPs into FinAI.</p>
    </Panel>
  </>
}
