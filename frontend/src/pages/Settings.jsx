import { useEffect, useState } from 'react'
import { Sun, Moon, Monitor, Download, LogOut, ShieldCheck } from 'lucide-react'
import { api } from '../api'
import { PageHeading, Panel, PinInput } from '../components/ui'
import { fmtDate } from '../lib/format'

export default function Settings({ auth, theme, setTheme, notify, onNameChanged, onExport, onLogout }) {
  const [profile, setProfile] = useState(null)
  const [name, setName] = useState(auth.fullName || '')
  const [savingName, setSavingName] = useState(false)
  const [mp, setMp] = useState({ current: '', next: '', confirm: '' })
  const [savingMpin, setSavingMpin] = useState(false)

  useEffect(() => { api.profile().then(p => { setProfile(p); setName(p.fullName) }).catch(() => {}) }, [])

  const saveName = async e => {
    e.preventDefault(); setSavingName(true)
    try { const p = await api.updateProfile(name.trim()); setProfile(p); onNameChanged(p.fullName); notify('Profile updated', 'success') }
    catch (err) { notify(err.message, 'error') } finally { setSavingName(false) }
  }
  const changeMpin = async e => {
    e.preventDefault()
    if (mp.next !== mp.confirm) return notify('New MPIN entries do not match.', 'warning')
    setSavingMpin(true)
    try { const r = await api.changeMpin(mp.current, mp.next); notify(r.message, 'success'); setMp({ current: '', next: '', confirm: '' }) }
    catch (err) { notify(err.message, 'error') } finally { setSavingMpin(false) }
  }
  const complete = v => v.length === 6

  return <>
    <PageHeading eyebrow="YOUR ACCOUNT" title="Settings" subtitle="Manage your profile, appearance and security." />
    <div className="settings-grid">
      <Panel title="Profile" subtitle="Your name appears across FinAI">
        <form className="form" onSubmit={saveName}>
          <label className="field"><span className="field-label">Full name</span><div className="input-wrap"><input value={name} onChange={e => setName(e.target.value)} maxLength={80} required /></div></label>
          <div className="grid-2">
            <label className="field"><span className="field-label">Mobile</span><div className="input-wrap"><input value={profile?.mobileNumber || auth.mobileNumber} disabled /></div></label>
            <label className="field"><span className="field-label">Email</span><div className="input-wrap"><input value={profile?.email || ''} disabled /></div></label>
          </div>
          <div className="form-foot"><small className="muted">{profile?.createdAt ? `Member since ${fmtDate(profile.createdAt.slice(0, 10))}` : ''}</small>
            <button className="btn primary" disabled={savingName || !name.trim() || name.trim() === auth.fullName}>{savingName ? 'Saving…' : 'Save profile'}</button></div>
        </form>
      </Panel>

      <Panel title="Appearance" subtitle="Choose how FinAI looks">
        <div className="theme-picker">{[['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor]].map(([v, l, Icon]) =>
          <button key={v} className={`theme-opt ${theme === v ? 'on' : ''}`} onClick={() => setTheme(v)}><span className={`theme-prev ${v}`} /><Icon size={16} />{l}</button>)}</div>
      </Panel>

      <Panel title="Change MPIN" subtitle="Use a 6-digit code that isn’t sequential or repeated" className="span-2">
        <form className="form pin-form" onSubmit={changeMpin}>
          <PinInput label="Current MPIN" value={mp.current} onChange={v => setMp(m => ({ ...m, current: v }))} masked />
          <PinInput label="New MPIN" value={mp.next} onChange={v => setMp(m => ({ ...m, next: v }))} masked />
          <PinInput label="Confirm new MPIN" value={mp.confirm} onChange={v => setMp(m => ({ ...m, confirm: v }))} masked />
          <div className="form-foot"><small className="muted"><ShieldCheck size={13} /> Five wrong attempts lock your account for 15 minutes.</small>
            <button className="btn primary" disabled={savingMpin || !complete(mp.current) || !complete(mp.next) || !complete(mp.confirm)}>{savingMpin ? 'Updating…' : 'Update MPIN'}</button></div>
        </form>
      </Panel>

      <Panel title="Your data" subtitle="Everything is stored privately against your account">
        <p className="muted">Download all your transactions as a CSV file for spreadsheets or tax-time record keeping.</p>
        <button className="btn ghost" onClick={onExport}><Download size={16} /> Export transactions (CSV)</button>
      </Panel>
      <Panel title="Session" subtitle={`Signed in as ${auth.mobileNumber}`}>
        <p className="muted">Sign out on shared devices. Tokens are kept only for this browser tab.</p>
        <button className="btn danger-soft" onClick={onLogout}><LogOut size={16} /> Log out</button>
      </Panel>
    </div>
    <p className="disclaimer">FinAI is a development prototype and not financial advice. Never share bank passwords, UPI PINs, CVVs or OTPs with any app.</p>
  </>
}
