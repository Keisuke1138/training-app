import { useState } from 'react'
import type { ExerciseType, SetValues } from '../../domain/types'
import { validateSetValues } from '../../domain/validation'
import Button from '../../ui/Button'
import NumberField from '../../ui/NumberField'

type Fields = {
  reps: string
  load: string
  distanceKm: string
  duration: string
  speedKmh: string
  inclinePct: string
}

function fields(type: ExerciseType, v: SetValues): Fields {
  return {
    reps: v.reps?.toString() ?? '',
    load: v.load ?? '',
    distanceKm: v.distanceKm?.toString() ?? '',
    duration: v.durationSec === undefined ? '' : (type === 'distance' ? Number((v.durationSec / 60).toFixed(2))
      : v.durationSec).toString(),
    speedKmh: v.speedKmh?.toString() ?? '',
    inclinePct: v.inclinePct?.toString() ?? ''
  }
}

const num = (s: string) => s.trim() === '' ? undefined : Number(s)

function SetFormFields({
  type,
  initial,
  submitLabel,
  onSubmit,
  onCancel
}: {
  type: ExerciseType
  initial: SetValues
  submitLabel: string
  onSubmit: (values: SetValues) => Promise<void>
  onCancel?: () => void
}) {
  const [f, setF] = useState(() => fields(type, initial))
  const [error, setError] = useState('')
  const field = (k: keyof Fields, label: string, inputMode?:
    'numeric' | 'decimal') => <NumberField label={label} value={f[k]} onChange={v => setF(old => ({
    ...old,
    [k]: v
  }))} inputMode={inputMode} />
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const values: SetValues = type === 'reps' ? {
      reps: num(f.reps),
      ...(f.load.trim() ? {
        load: f.load.trim()
      } : {})
    } : type === 'distance' ? {
      distanceKm: num(f.distanceKm),
      durationSec: num(f.duration) === undefined ? undefined : Math.round(Number(f.duration) * 60),
      ...(num(f.speedKmh) === undefined ? {} : {
        speedKmh: num(f.speedKmh)
      }),
      ...(num(f.inclinePct) === undefined ? {} : {
        inclinePct: num(f.inclinePct)
      })
    } : {
      durationSec: num(f.duration)
    }
    const invalid = validateSetValues(type, values)
    if (invalid) {
      setError(invalid)
      return
    }
    try {
      await onSubmit(values)
      setError('')
    } catch (err) {
      setF(f)
      setError(err instanceof Error ? err.message : String(err))
    }
  }
  return <form onSubmit={e => void submit(e)} className="space-y-2">
    {type === 'reps' ? <>
      {field('reps', '回数', 'numeric')}
      <label className="block">
        負荷(任意)
        <input className="block min-h-11 w-full rounded bg-slate-700 px-3" value={f.load}
          onFocus={e => e.currentTarget.select()} onChange={e => setF({
          ...f,
          load: e.target.value
        })} />
      </label>
    </> : type === 'distance' ? <>
      {field('distanceKm', '距離 (km)')}
      {field('duration', '時間 (分)')}
      {field('speedKmh', '速度 (km/h・任意)')}
      {field('inclinePct', '傾斜 (%・任意)')}
    </> : field('duration', '時間 (秒)')}
    {error && <p role="alert" className="text-rose-400">
      {error}
    </p>}
    <div className="flex gap-2">
      <Button type="submit">
        {submitLabel}
      </Button>
      {onCancel && <Button type="button" variant="secondary" onClick={onCancel}>キャンセル</Button>}
    </div>
  </form>
}

export default function SetForm(props: Parameters<typeof SetFormFields>[0]) {
  return <SetFormFields key={`${props.type}:${JSON.stringify(props.initial)}`} {...props} />
}
