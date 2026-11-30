import { useId } from 'react'

export default function NumberField({
  label,
  value,
  onChange,
  error,
  step,
  unit,
  inputMode = 'decimal'
}: {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  step?: string
  unit?: string
  inputMode?: 'numeric' | 'decimal'
}) {
  const id = useId()
  return <div>
    <label htmlFor={id} className="block">
      {label}
    </label>
    <input id={id} type="text" inputMode={inputMode} data-step={step} value={value}
      onFocus={e => e.currentTarget.select()} onChange={e =>
      onChange(e.target.value)} className="min-h-11 w-full rounded bg-slate-700 px-3" />
    {unit && <span>
      {unit}
    </span>}
    {error && <p role="alert" className="text-rose-400">
      {error}
    </p>}
  </div>
}
