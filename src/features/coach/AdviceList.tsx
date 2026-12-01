import { useState } from 'react'
import { Link } from 'react-router-dom'
import { setRoutineItemTarget } from '../../data/routines'
import { TONE_LABELS, type Advice } from '../../domain/coach'
import Button from '../../ui/Button'

const borders = { warn: 'border-amber-400', suggest: 'border-sky-400', praise: 'border-emerald-400' }

export default function AdviceList({ advice }: { advice: Advice[] }) {
  const [error, setError] = useState('')
  async function adjustTarget(adjust: NonNullable<Advice['adjust']>) {
    setError('')
    try {
      await setRoutineItemTarget(adjust.routineId, adjust.exerciseId, adjust.field, adjust.value)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }
  return <>
    <ul className="space-y-2">
      {advice.map((item) => <li key={item.id} className="space-y-1 rounded-lg bg-slate-700 p-3">
        <span className={`rounded border px-2 text-xs ${borders[item.tone]}`}>{TONE_LABELS[item.tone]}</span>
        <p className="font-bold">{item.title}</p>
        <p>{item.body}</p>
        {item.link ? <Link to={item.link.to} className="inline-flex min-h-11 items-center text-emerald-400">
          {item.link.label}
        </Link> : item.adjust && <Button variant="secondary" onClick={() => void adjustTarget(item.adjust!)}>
          {item.adjust.label}
        </Button>}
      </li>)}
    </ul>
    {error && <p role="alert">{error}</p>}
  </>
}
