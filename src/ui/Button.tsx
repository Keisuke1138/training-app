import type { ButtonHTMLAttributes } from 'react'

export default function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
}) {
  return <button className={`min-h-11 rounded-lg px-4 py-2 font-medium ${variant === 'primary' ?
    'bg-emerald-500 text-slate-900' : variant === 'danger' ? 'bg-rose-600 text-white' :
      'border border-slate-500 bg-slate-700 text-white'}
    aria-pressed:bg-emerald-500 aria-pressed:text-slate-900 ${className}`} {...props} />
}
