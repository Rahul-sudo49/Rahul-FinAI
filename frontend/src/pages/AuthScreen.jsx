import { useEffect, useState } from 'react'
import { ShieldCheck, Smartphone, Mail, KeyRound, Sparkles, PieChart, Target, TerminalSquare, ArrowLeft } from 'lucide-react'
import { api } from '../api'
import Logo from '../components/Logo'
import { PinInput } from '../components/ui'

const TITLES = {
  login: ['Welcome back', 'Sign in with your mobile number and 6-digit MPIN.'],
  register: ['Create your account', 'Verify your email address, then set a 6-digit MPIN.'],
  forgot: ['Reset your MPIN', 'Verify your registered email address to choose a new MPIN.']
}

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({ fullName: '', email: '', mobileNumber: '+91', smsOtp: '', emailOtp: '', mpin: '', confirmMpin: '', verificationToken: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [devOtp, setDevOtp] = useState(false)
  const [emailOnly, setEmailOnly] = useState(true)

  useEffect(() => {
    api.health().then(h => {
      setDevOtp(h.otpMode === 'DEV_CONSOLE')
      setEmailOnly(h.otpEmailOnly === 'true' || h.otpMode === 'EMAIL_ONLY')
    }).catch(() => {})
  }, [])
  useEffect(() => { if (cooldown <= 0) return; const t = setTimeout(() => setCooldown(c => c - 1), 1000); return () => clearTimeout(t) }, [cooldown])

  const set = (name, value) => setForm(f => ({ ...f, [name]: value }))
  const update = e => set(e.target.name, e.target.value)
  const go = (m, s = 1) => { setMode(m); setStep(s); setError(''); setMessage(''); setForm(f => ({ ...f, smsOtp: '', emailOtp: '', mpin: '', confirmMpin: '' })) }
  const run = async action => { setBusy(true); setError(''); setMessage(''); try { await action() } catch (e) { setError(e.message) } finally { setBusy(false) } }
  const mobile = () => form.mobileNumber.replace(/[\s()-]/g, '')
  const mpinMismatch = () => { if (form.mpin !== form.confirmMpin) { setError('MPIN entries do not match.'); return true } return false }

  const login = e => { e.preventDefault(); run(async () => onAuthenticated(await api.login({ mobileNumber: mobile(), mpin: form.mpin }))) }
  const startRegister = e => { e?.preventDefault(); run(async () => { const r = await api.registerStart({ fullName: form.fullName, email: form.email, mobileNumber: mobile() }); setMessage(r.message); setStep(2); setCooldown(60) }) }
  const verifyRegister = e => { e.preventDefault(); run(async () => { const r = await api.registerVerify({ mobileNumber: mobile(), email: form.email, smsOtp: emailOnly ? undefined : form.smsOtp, emailOtp: form.emailOtp }); set('verificationToken', r.verificationToken); setStep(3); setMessage(r.message) }) }
  const completeRegister = e => { e.preventDefault(); if (mpinMismatch()) return; run(async () => onAuthenticated(await api.registerComplete({ verificationToken: form.verificationToken, mpin: form.mpin }))) }
  const forgotStart = e => { e?.preventDefault(); run(async () => { const r = await api.forgotStart({ mobileNumber: mobile(), email: form.email }); setMessage(r.message); setStep(2); setCooldown(60) }) }
  const forgotComplete = e => { e.preventDefault(); if (mpinMismatch()) return; run(async () => { const r = await api.forgotComplete({ mobileNumber: mobile(), email: form.email, smsOtp: emailOnly ? undefined : form.smsOtp, emailOtp: form.emailOtp, newMpin: form.mpin }); go('login'); setMessage(r.message) }) }

  const input = (label, name, type = 'text', placeholder = '', icon) => {
    const Icon = icon
    return <label className="field"><span className="field-label">{label}</span>
      <div className="input-wrap">{Icon && <Icon size={16} />}<input name={name} type={type} value={form[name]} onChange={update} placeholder={placeholder} required autoComplete="off" /></div></label>
  }
  const submit = label => <button className="btn primary block" disabled={busy}>{busy ? 'Please wait…' : label}</button>
  const resend = (start, label = 'codes') => <button type="button" className="link-btn" disabled={cooldown > 0 || busy} onClick={start}>{cooldown > 0 ? `Resend ${label} in ${cooldown}s` : `Resend ${label}`}</button>
  const [title, defaultSubtitle] = TITLES[mode]
  const subtitle = mode === 'register'
    ? (emailOnly ? 'Verify your email address, then set a 6-digit MPIN.' : 'We verify both your mobile number and email, then you set an MPIN.')
    : mode === 'forgot'
      ? (emailOnly ? 'Verify your registered email address to choose a new MPIN.' : 'Verify with fresh SMS and email codes to choose a new MPIN.')
      : defaultSubtitle

  return <div className="auth-layout">
    <aside className="auth-aside">
      <div className="auth-aside-inner">
        <div className="auth-brand"><Logo size={44} /><div><b>FinAI</b><small>PERSONAL FINANCE</small></div></div>
        <h2>Money that finally makes sense.</h2>
        <p>Track every rupee, plan budgets, reach your goals and get answers from an AI that understands your numbers.</p>
        <ul className="feature-list">
          <li><span><PieChart size={18} /></span><div><b>Smart insights</b><small>See where your money goes each month</small></div></li>
          <li><span><Target size={18} /></span><div><b>Budgets & goals</b><small>Stay on track and celebrate progress</small></div></li>
          <li><span><Sparkles size={18} /></span><div><b>AI assistant</b><small>Ask questions in plain language</small></div></li>
          <li><span><ShieldCheck size={18} /></span><div><b>Secure sign-in</b><small>{emailOnly ? 'Email verification and a private MPIN' : 'Two-channel OTP and a private MPIN'}</small></div></li>
        </ul>
      </div>
      <div className="auth-orb a" /><div className="auth-orb b" />
    </aside>

    <main className="auth-main">
      <div className="auth-card">
        <div className="auth-brand mobile-only"><Logo size={40} /><div><b>FinAI</b><small>PERSONAL FINANCE</small></div></div>
        <div className="auth-intro"><span className="eyebrow">SECURE ACCESS</span><h1>{title}</h1><p>{subtitle}</p></div>

        {devOtp && mode !== 'login' && <div className="callout"><TerminalSquare size={16} /><span><b>Developer mode:</b> OTPs are printed in the backend console instead of being sent.</span></div>}

        {mode === 'login' && <form onSubmit={login}>
          {input('Mobile number', 'mobileNumber', 'tel', '+919876543210', Smartphone)}
          <PinInput label="6-digit MPIN" value={form.mpin} onChange={v => set('mpin', v)} masked />
          {submit('Sign in securely')}
          <div className="auth-links"><button type="button" onClick={() => go('forgot')}>Forgot MPIN?</button><button type="button" onClick={() => go('register')}>Create account</button></div>
        </form>}

        {mode === 'register' && step === 1 && <form onSubmit={startRegister}>
          {input('Full name', 'fullName', 'text', 'Your name')}
          {input('Email address', 'email', 'email', 'you@example.com', Mail)}
          {input('Mobile number (with country code)', 'mobileNumber', 'tel', '+919876543210', Smartphone)}
          {submit(emailOnly ? 'Send email code' : 'Send SMS + email codes')}
          {emailOnly && <p className="hint">During the free-trial period, verification is by email. Your mobile number is retained for sign-in.</p>}
          <div className="auth-links"><button type="button" onClick={() => go('login')}><ArrowLeft size={14} /> Back to sign in</button></div>
        </form>}

        {mode === 'register' && step === 2 && <form onSubmit={verifyRegister}>
          {!emailOnly && <PinInput label="SMS code" value={form.smsOtp} onChange={v => set('smsOtp', v)} autoFocus />}
          <PinInput label={emailOnly ? 'Email verification code' : 'Email code'} value={form.emailOtp} onChange={v => set('emailOtp', v)} autoFocus={emailOnly} />
          {submit(emailOnly ? 'Verify email code' : 'Verify both codes')}
          <div className="auth-links"><button type="button" onClick={() => setStep(1)}><ArrowLeft size={14} /> Edit details</button>{resend(startRegister, emailOnly ? 'email code' : 'codes')}</div>
        </form>}

        {mode === 'register' && step === 3 && <form onSubmit={completeRegister}>
          <PinInput label="Create MPIN" value={form.mpin} onChange={v => set('mpin', v)} masked autoFocus />
          <PinInput label="Confirm MPIN" value={form.confirmMpin} onChange={v => set('confirmMpin', v)} masked />
          <p className="hint"><KeyRound size={14} /> Avoid repeated or sequential digits such as 111111 or 123456.</p>
          {submit('Activate my account')}
        </form>}

        {mode === 'forgot' && step === 1 && <form onSubmit={forgotStart}>
          {input('Registered mobile number', 'mobileNumber', 'tel', '+919876543210', Smartphone)}
          {input('Registered email', 'email', 'email', 'you@example.com', Mail)}
          {submit(emailOnly ? 'Send email recovery code' : 'Send recovery codes')}
          <div className="auth-links"><button type="button" onClick={() => go('login')}><ArrowLeft size={14} /> Back to sign in</button></div>
        </form>}

        {mode === 'forgot' && step === 2 && <form onSubmit={forgotComplete}>
          {!emailOnly && <PinInput label="SMS code" value={form.smsOtp} onChange={v => set('smsOtp', v)} autoFocus />}
          <PinInput label={emailOnly ? 'Email recovery code' : 'Email code'} value={form.emailOtp} onChange={v => set('emailOtp', v)} autoFocus={emailOnly} />
          <PinInput label="New MPIN" value={form.mpin} onChange={v => set('mpin', v)} masked />
          <PinInput label="Confirm new MPIN" value={form.confirmMpin} onChange={v => set('confirmMpin', v)} masked />
          {submit('Reset MPIN')}
          <div className="auth-links"><button type="button" onClick={() => setStep(1)}><ArrowLeft size={14} /> Back</button>{resend(forgotStart, emailOnly ? 'email recovery code' : 'codes')}</div>
        </form>}

        {error && <p className="form-msg error" role="alert">{error}</p>}
        {message && <p className="form-msg success" role="status">{message}</p>}
        <div className="auth-foot"><ShieldCheck size={14} /> MPIN protected · OTP verified · Never share your codes</div>
      </div>
    </main>
  </div>
}
