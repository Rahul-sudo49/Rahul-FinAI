import { useEffect, useRef } from 'react'
import { X, CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react'

export function PageHeading({ eyebrow, title, subtitle, action }) {
  return <div className="page-heading">
    <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {action && <div className="page-action">{action}</div>}
  </div>
}

export function Panel({ title, subtitle, action, children, className = '' }) {
  return <section className={`panel ${className}`}>
    {(title || action) && <div className="panel-head"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>{action}</div>}
    {children}
  </section>
}

export function Stat({ title, value, icon: Icon, tone = 'violet', note, chip }) {
  return <div className="stat-card">
    <div className="stat-top"><span>{title}</span><div className={`stat-icon ${tone}`}><Icon size={18} /></div></div>
    <h2>{value}</h2>
    <div className="stat-foot"><small>{note}</small>{chip}</div>
  </div>
}

export const Progress = ({ percent, color, tone }) => (
  <div className="progress"><span className={tone || ''} style={{ width: `${Math.min(Math.max(percent, 0), 100)}%`, ...(color ? { background: color } : {}) }} /></div>
)

export const Empty = ({ icon: Icon, title, text, action }) => (
  <div className="empty">{Icon && <div className="empty-icon"><Icon size={24} /></div>}<b>{title}</b>{text && <p>{text}</p>}{action}</div>
)

export function Modal({ title, eyebrow, onClose, children, width = 460 }) {
  const ref = useRef(null)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    ref.current?.querySelector('input, select')?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return <div className="modal-backdrop" onMouseDown={onClose}>
    <div className="modal" ref={ref} role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }} onMouseDown={e => e.stopPropagation()}>
      <div className="modal-head"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      {children}
    </div>
  </div>
}

export function Confirm({ title, text, confirmLabel = 'Delete', onConfirm, onClose }) {
  return <Modal title={title} onClose={onClose} width={400}>
    <p className="modal-text">{text}</p>
    <div className="modal-actions">
      <button className="btn ghost" onClick={onClose}>Cancel</button>
      <button className="btn danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
    </div>
  </Modal>
}

const toastIcons = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle }
export function Toasts({ toasts, dismiss }) {
  return <div className="toasts" aria-live="polite">
    {toasts.map(t => { const Icon = toastIcons[t.kind] || Info; return <div key={t.id} className={`toast ${t.kind}`}><Icon size={18} /><span>{t.msg}</span><button onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={14} /></button></div> })}
  </div>
}

/** Six-box digit input used for OTPs and MPINs. Supports paste and backspace navigation. */
export function PinInput({ value, onChange, masked = false, label, autoFocus = false }) {
  const refs = useRef([])
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '')
  const set = (i, ch) => { const next = digits.slice(); next[i] = ch; onChange(next.join('')) }
  return <div className="pin-field"><span className="field-label">{label}</span>
    <div className="pin-row" onPaste={e => {
      const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
      if (text) { e.preventDefault(); onChange(text); refs.current[Math.min(text.length, 5)]?.focus() }
    }}>
      {digits.map((d, i) => <input key={i} ref={el => (refs.current[i] = el)} className="pin-box" value={d} autoFocus={autoFocus && i === 0}
        type={masked ? 'password' : 'text'} inputMode="numeric" autoComplete="one-time-code" maxLength={1} aria-label={`${label} digit ${i + 1}`}
        onChange={e => { const ch = e.target.value.replace(/\D/g, '').slice(-1); set(i, ch); if (ch && i < 5) refs.current[i + 1]?.focus() }}
        onKeyDown={e => {
          if (e.key === 'Backspace' && !digits[i] && i > 0) { refs.current[i - 1]?.focus(); set(i - 1, '') }
          if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
          if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus()
        }} />)}
    </div></div>
}
