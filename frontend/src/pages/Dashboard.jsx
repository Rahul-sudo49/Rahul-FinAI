import { useEffect, useState } from 'react'
import {
  Plus, TrendingUp, TrendingDown, Wallet, PiggyBank, ArrowLeftRight, Lightbulb, AlertTriangle,
  CheckCircle2, Info, Target, ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts'
import { api } from '../api'
import { PageHeading, Panel, Stat, Progress, Empty } from '../components/ui'
import TransactionList from '../components/TransactionList'
import { categoryMeta, CHART_COLORS } from '../lib/categories'
import { money, longDate, greeting, firstName, daysUntil } from '../lib/format'

const insightIcon = { success: CheckCircle2, warning: AlertTriangle, danger: AlertTriangle, info: Info }

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tip"><b>{label}</b>{payload.map(p => <div key={p.dataKey}><i style={{ background: p.color }} />{p.name}: {money(p.value)}</div>)}</div>
}

export default function Dashboard({ summary, transactions, version, userName, onAdd, setPage }) {
  const [budgets, setBudgets] = useState([])
  const [goals, setGoals] = useState([])
  useEffect(() => { api.budgets().then(setBudgets).catch(() => {}); api.goals().then(setGoals).catch(() => {}) }, [version])

  const m = summary.month || { income: 0, expenses: 0, savings: 0, savingsRate: null, label: '' }
  const prev = Number(summary.previousMonthExpenses || 0)
  const change = prev > 0 ? Math.round((Number(m.expenses) - prev) / prev * 100) : null
  const categories = (summary.categories || []).map((c, i) => ({ ...c, value: Number(c.value), color: categoryMeta(c.name).color || CHART_COLORS[i % CHART_COLORS.length] }))
  const trend = (summary.monthly || []).map(p => ({ ...p, income: Number(p.income), expenses: Number(p.expenses) }))
  const hasTrend = trend.some(p => p.income || p.expenses)
  const catTotal = categories.reduce((s, c) => s + c.value, 0)

  return <>
    <PageHeading eyebrow={longDate().toUpperCase()} title={`${greeting()}, ${firstName(userName)} 👋`} subtitle="Here’s how your money is doing this month."
      action={<button className="btn primary" onClick={onAdd}><Plus size={17} /> Add transaction</button>} />

    <div className="hero">
      <div className="hero-main">
        <span className="hero-label">TOTAL BALANCE</span>
        <h2>{money(summary.balance)}</h2>
        <p><TrendingUp size={15} /> All income minus all expenses you’ve recorded</p>
      </div>
      <div className="hero-split">
        <div><small>{m.label || 'This month'} income</small><b>{money(m.income)}</b></div>
        <div><small>{m.label || 'This month'} expenses</small><b>{money(m.expenses)}</b></div>
        <div><small>Saved this month</small><b>{money(m.savings)}</b></div>
      </div>
      <div className="hero-orb a" /><div className="hero-orb b" />
    </div>

    <div className="stat-grid">
      <Stat title="Income this month" value={money(m.income)} icon={TrendingUp} tone="green" note="Money coming in" />
      <Stat title="Spent this month" value={money(m.expenses)} icon={TrendingDown} tone="red" note={prev > 0 ? `Last month ${money(prev, true)}` : 'Money going out'}
        chip={change !== null && <span className={`chip-delta ${change > 0 ? 'bad' : 'good'}`}>{change > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(change)}%</span>} />
      <Stat title="Savings rate" value={m.savingsRate === null || m.savingsRate === undefined ? '—' : `${Math.round(m.savingsRate)}%`} icon={PiggyBank} tone="violet" note={m.savingsRate === null || m.savingsRate === undefined ? 'Add income to see this' : 'Of this month’s income'} />
      <Stat title="Transactions" value={summary.count} icon={ArrowLeftRight} tone="blue" note="Records in your account" />
    </div>

    <div className="two-col wide-left">
      <Panel title="Cash flow" subtitle="Income vs expenses, last 6 months">
        {hasTrend ? <div className="chart"><ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16345C" stopOpacity=".35" /><stop offset="100%" stopColor="#16345C" stopOpacity="0" /></linearGradient>
              <linearGradient id="ge" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#79B8EA" stopOpacity=".28" /><stop offset="100%" stopColor="#79B8EA" stopOpacity="0" /></linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} tickFormatter={v => money(v, true)} width={62} />
            <Tooltip content={<ChartTip />} cursor={{ stroke: 'var(--border)' }} />
            <Area name="Income" dataKey="income" stroke="#16345C" strokeWidth={2.5} fill="url(#gi)" />
            <Area name="Expenses" dataKey="expenses" stroke="#79B8EA" strokeWidth={2.5} fill="url(#ge)" />
          </AreaChart></ResponsiveContainer></div>
          : <Empty icon={TrendingUp} title="No activity yet" text="Your six-month trend appears here once you add transactions." />}
        <div className="legend"><span><i style={{ background: '#16345C' }} />Income</span><span><i style={{ background: '#79B8EA' }} />Expenses</span></div>
      </Panel>

      <Panel title="Spending breakdown" subtitle={m.label || 'This month'}>
        {categories.length ? <>
          <div className="donut"><ResponsiveContainer width="100%" height="100%"><PieChart>
            <Pie data={categories} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3} stroke="none">{categories.map(c => <Cell key={c.name} fill={c.color} />)}</Pie>
            <Tooltip content={<ChartTip />} /></PieChart></ResponsiveContainer>
            <div className="donut-center"><small>Spent</small><b>{money(catTotal, true)}</b></div></div>
          <div className="cat-list">{categories.slice(0, 5).map(c => <div key={c.name}><span><i style={{ background: c.color }} />{c.name}</span><b>{money(c.value)}</b></div>)}</div>
        </> : <Empty icon={Wallet} title="No expenses this month" text="Add an expense to see where your money goes." />}
      </Panel>
    </div>

    <div className="two-col">
      <Panel title="Insights" subtitle="Smart observations from your data" action={<Lightbulb size={18} className="muted-icon" />}>
        <div className="insights">{(summary.insights || []).map((i, idx) => { const Icon = insightIcon[i.type] || Info; return <div key={idx} className={`insight ${i.type}`}><Icon size={18} /><div><b>{i.title}</b><p>{i.text}</p></div></div> })}</div>
      </Panel>
      <Panel title="Budgets" subtitle="This month" action={<button className="link-btn" onClick={() => setPage('Budgets')}>Manage →</button>}>
        {budgets.length ? <div className="mini-list">{budgets.slice(0, 4).map(b => {
          const meta = categoryMeta(b.category)
          return <div key={b.id} className="mini-item"><div className="mini-top"><span><i style={{ background: meta.color }} />{b.category}</span><b>{money(b.spent, true)} / {money(b.monthlyLimit, true)}</b></div><Progress percent={b.percent} tone={b.percent >= 100 ? 'danger' : b.percent >= 80 ? 'warn' : ''} color={b.percent < 80 ? meta.color : undefined} /></div>
        })}</div> : <Empty icon={Target} title="No budgets yet" text="Set monthly limits to stay on track." action={<button className="btn soft" onClick={() => setPage('Budgets')}>Create a budget</button>} />}
      </Panel>
    </div>

    <div className="two-col">
      <Panel title="Savings goals" action={<button className="link-btn" onClick={() => setPage('Goals')}>View all →</button>}>
        {goals.length ? <div className="mini-list">{goals.slice(0, 3).map(g => {
          const pct = Number(g.targetAmount) ? Number(g.savedAmount) / Number(g.targetAmount) * 100 : 0; const d = daysUntil(g.targetDate)
          return <div key={g.id} className="mini-item"><div className="mini-top"><span>{g.name}</span><b>{Math.round(pct)}%</b></div><Progress percent={pct} /><small className="muted">{money(g.savedAmount)} of {money(g.targetAmount)}{d !== null && (d >= 0 ? ` · ${d} days left` : ' · past target date')}</small></div>
        })}</div> : <Empty icon={PiggyBank} title="No goals yet" text="Save for a trip, a gadget or an emergency fund." action={<button className="btn soft" onClick={() => setPage('Goals')}>Create a goal</button>} />}
      </Panel>
      <Panel title="Recent transactions" action={<button className="link-btn" onClick={() => setPage('Transactions')}>View all →</button>}>
        <TransactionList transactions={transactions.slice(0, 5)} />
      </Panel>
    </div>
  </>
}
