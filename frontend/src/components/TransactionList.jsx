import { Pencil, Trash2, ArrowLeftRight } from 'lucide-react'
import { categoryMeta } from '../lib/categories'
import { fmtDate, money } from '../lib/format'
import { Empty } from './ui'

export default function TransactionList({ transactions, onEdit, onDelete, emptyText = 'No transactions yet. Add your first one to get started.' }) {
  if (!transactions.length) return <Empty icon={ArrowLeftRight} title="Nothing to show" text={emptyText} />
  return <div className="tx-list">{transactions.map(t => {
    const meta = categoryMeta(t.category); const Icon = meta.icon; const income = t.type === 'INCOME'
    const source = t.source || 'MANUAL'
    return <div className="tx-row" key={t.id}>
      <div className="tx-icon" style={{ '--c': meta.color }}><Icon size={18} /></div>
      <div className="tx-info">
        <b>{t.title}</b>
        <small>{t.category} · {fmtDate(t.date)}{t.merchantName && t.merchantName !== t.title ? ` · ${t.merchantName}` : ''}</small>
        <span className="tx-meta"><span className={`source-tag ${source.toLowerCase()}`}>{source === 'SANDBOX' ? 'Sandbox import' : source === 'AA' ? 'Bank import' : 'Manual'}</span>{t.categorySource === 'UNKNOWN' && <span className="source-tag needs-review">Needs review</span>}
          {t.categorySource === 'AI' && <span className="source-tag">AI categorized</span>}
          {t.categorySource === 'RULE' && source !== 'MANUAL' && <span className="source-tag">Rule matched</span>}
          {t.categorySource === 'USER' && source !== 'MANUAL' && <span className="source-tag">Your preference</span>}</span>
      </div>
      <strong className={income ? 'positive' : 'negative'}>{income ? '+' : '−'}{money(t.amount)}</strong>
      {(onEdit || onDelete) && <div className="row-actions">
        {onEdit && source === 'MANUAL' && <button className="icon-btn" onClick={() => onEdit(t)} title="Edit" aria-label={`Edit ${t.title}`}><Pencil size={15} /></button>}
        {onDelete && <button className="icon-btn danger" onClick={() => onDelete(t)} title="Delete" aria-label={`Delete ${t.title}`}><Trash2 size={15} /></button>}
      </div>}
    </div>
  })}</div>
}
