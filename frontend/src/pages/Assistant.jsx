import { useEffect, useRef, useState } from 'react'
import { Sparkles, Send, RotateCcw } from 'lucide-react'
import { api } from '../api'
import { PageHeading } from '../components/ui'
import { firstName } from '../lib/format'

const SUGGESTIONS = ['How much did I spend this month?', 'What are my top spending categories?', 'How are my budgets doing?', 'How can I save more?']

export default function Assistant({ userName }) {
  const intro = { role: 'assistant', text: `Hi ${firstName(userName)}! I’m FinAI. I can look at your transactions, budgets and goals and answer questions about them. I can’t see bank accounts that aren’t connected, and I never need your PINs or OTPs.` }
  const [messages, setMessages] = useState([intro])
  const [text, setText] = useState('')
  const [thinking, setThinking] = useState(false)
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, thinking])

  const send = async question => {
    const q = (question ?? text).trim()
    if (!q || thinking) return
    setMessages(m => [...m, { role: 'user', text: q }]); setText(''); setThinking(true)
    try { const r = await api.chat(q); setMessages(m => [...m, { role: 'assistant', text: r.reply }]) }
    catch (e) { setMessages(m => [...m, { role: 'assistant', text: e.message, error: true }]) }
    finally { setThinking(false) }
  }

  return <>
    <PageHeading eyebrow="YOUR FINANCIAL COMPANION" title="AI assistant" subtitle="Ask questions about your spending, budgets and goals."
      action={<button className="btn ghost" onClick={() => setMessages([intro])}><RotateCcw size={15} /> New chat</button>} />
    <div className="panel chat">
      <div className="chat-head"><div className="ai-mark"><Sparkles size={20} /></div><div><b>FinAI Assistant</b><small>Informational only — not financial advice</small></div></div>
      <div className="messages">
        {messages.map((m, i) => <div key={i} className={`bubble ${m.role} ${m.error ? 'error' : ''}`}>{m.text}</div>)}
        {thinking && <div className="bubble assistant typing"><i /><i /><i /></div>}
        <div ref={end} />
      </div>
      {messages.length === 1 && <div className="chips-row">{SUGGESTIONS.map(s => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}</div>}
      <form className="chat-form" onSubmit={e => { e.preventDefault(); send() }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Ask FinAI a question…" maxLength={1000} />
        <button className="send" aria-label="Send" disabled={thinking || !text.trim()}><Send size={18} /></button>
      </form>
    </div>
  </>
}
