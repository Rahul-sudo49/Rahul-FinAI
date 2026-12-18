// API client. Tokens live in sessionStorage (current tab only).
const API = import.meta.env.VITE_API_URL || '/api'
let onUnauthorized = null

export const setUnauthorizedHandler = handler => { onUnauthorized = handler }

export const setAccessToken = (token, refreshToken = null) => {
  if (token) sessionStorage.setItem('finai-access-token', token)
  else sessionStorage.removeItem('finai-access-token')
  if (refreshToken) sessionStorage.setItem('finai-refresh-token', refreshToken)
  else if (!token) sessionStorage.removeItem('finai-refresh-token')
}

async function request(path, options = {}, retried = false) {
  const { blob, ...fetchOptions } = options
  const token = sessionStorage.getItem('finai-access-token')
  let response
  try {
    response = await fetch(`${API}${path}`, {
      ...fetchOptions,
      headers: {
        ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(fetchOptions.headers || {})
      }
    })
  } catch {
    throw new Error('Cannot reach the FinAI backend. Start Spring Boot on port 8080 and retry.')
  }

  if (response.status === 401 && token && !retried && !path.startsWith('/auth/')) {
    const refreshToken = sessionStorage.getItem('finai-refresh-token')
    if (refreshToken) {
      try {
        const renewed = await fetch(`${API}/auth/refresh`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken })
        })
        if (renewed.ok) {
          const session = await renewed.json()
          setAccessToken(session.accessToken, session.refreshToken)
          return request(path, options, true)
        }
      } catch { /* fall through to sign-out */ }
    }
    setAccessToken(null)
    onUnauthorized?.()
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try { const body = await response.json(); message = body.error || body.message || message } catch { /* keep default */ }
    throw new Error(message)
  }
  if (response.status === 204) return null
  return blob ? response.blob() : response.json()
}

const send = (method, path, data) => request(path, { method, ...(data !== undefined ? { body: JSON.stringify(data) } : {}) })
const post = (path, data) => send('POST', path, data)
const put = (path, data) => send('PUT', path, data)
const del = path => send('DELETE', path)

export const api = {
  health: () => request('/health'),
  // auth
  registerStart: d => post('/auth/register/start', d),
  registerVerify: d => post('/auth/register/verify', d),
  registerComplete: d => post('/auth/register/complete', d),
  login: d => post('/auth/login', d),
  forgotStart: d => post('/auth/mpin/forgot/start', d),
  forgotComplete: d => post('/auth/mpin/forgot/complete', d),
  // admin (server checks the signed-in account against FINAI_ADMIN_EMAIL)
  adminAccess: () => request('/admin/access'),
  adminUsers: () => request('/admin/users'),
  // profile
  profile: () => request('/profile'),
  updateProfile: fullName => put('/profile', { fullName }),
  changeMpin: (currentMpin, newMpin) => post('/profile/change-mpin', { currentMpin, newMpin }),
  // transactions
  transactions: () => request('/transactions'),
  addTransaction: d => post('/transactions', d),
  updateTransaction: (id, d) => put(`/transactions/${id}`, d),
  deleteTransaction: id => del(`/transactions/${id}`),
  categorizeTransaction: (id, category, rememberMerchant = true) => request(`/transactions/${id}/category`, { method: 'PATCH', body: JSON.stringify({ category, rememberMerchant }) }),
  exportTransactions: () => request('/transactions/export', { blob: true }),
  summary: () => request('/dashboard/summary'),
  // budgets
  budgets: () => request('/budgets'),
  saveBudget: (category, monthlyLimit) => put('/budgets', { category, monthlyLimit }),
  deleteBudget: id => del(`/budgets/${id}`),
  // goals
  goals: () => request('/goals'),
  addGoal: d => post('/goals', d),
  updateGoal: (id, d) => put(`/goals/${id}`, d),
  contributeGoal: (id, amount) => post(`/goals/${id}/contribute`, { amount }),
  deleteGoal: id => del(`/goals/${id}`),
  // assistant + banks
  chat: message => post('/assistant/chat', { message }),
  bankAccounts: () => request('/bank-accounts'),
  demoBanks: () => request('/bank-accounts/demo-banks'),
  connectDemoBank: (bankName, consentAccepted) => post('/bank-accounts/sandbox/connect', { bankName, consentAccepted }),
  importSandboxTransactions: id => post(`/bank-accounts/${id}/sandbox/import`),
  disconnectBank: id => del(`/bank-accounts/${id}`)
}
