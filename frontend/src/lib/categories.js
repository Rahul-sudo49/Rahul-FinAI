import {
  Utensils, ShoppingBag, ShoppingCart, Home, Car, HeartPulse, Clapperboard, Receipt, GraduationCap, Plane,
  Wallet, Briefcase, TrendingUp, Gift, Tag, CircleDollarSign
} from 'lucide-react'

export const EXPENSE_CATEGORIES = [
  { name: 'Food', icon: Utensils, color: '#D39A32' },
  { name: 'Shopping', icon: ShoppingBag, color: '#4F79A5' },
  { name: 'Groceries', icon: ShoppingCart, color: '#3979B5' },
  { name: 'Housing', icon: Home, color: '#16345C' },
  { name: 'Transport', icon: Car, color: '#3979B5' },
  { name: 'Healthcare', icon: HeartPulse, color: '#B95D68' },
  { name: 'Entertainment', icon: Clapperboard, color: '#6D75A8' },
  { name: 'Bills', icon: Receipt, color: '#6B8EAE' },
  { name: 'Education', icon: GraduationCap, color: '#5796C8' },
  { name: 'Travel', icon: Plane, color: '#2F8B78' },
  { name: 'Other', icon: Tag, color: '#94A3B8' }
]

export const INCOME_CATEGORIES = [
  { name: 'Salary', icon: Wallet, color: '#2F8B78' },
  { name: 'Freelance', icon: Briefcase, color: '#2F8B78' },
  { name: 'Investments', icon: TrendingUp, color: '#2F8B78' },
  { name: 'Gift', icon: Gift, color: '#2F8B78' },
  { name: 'Income', icon: CircleDollarSign, color: '#2F8B78' }
]

const all = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]
export const categoryMeta = name => all.find(c => c.name.toLowerCase() === String(name).toLowerCase()) || { name, icon: Tag, color: '#94A3B8' }
export const CHART_COLORS = ['#16345C', '#4F79A5', '#D39A32', '#3979B5', '#2F8B78', '#6D75A8', '#B95D68', '#5796C8']
