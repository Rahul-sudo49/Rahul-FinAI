import { Wallet } from 'lucide-react'
export default function Logo({ size = 40 }) {
  return <div className="brand-mark" style={{ width: size, height: size }}><Wallet size={size * 0.5} /></div>
}
