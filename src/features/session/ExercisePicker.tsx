import { useState } from 'react'
import type { Exercise, ExerciseCategory } from '../../domain/types'
import { CATEGORY_LABELS } from '../../domain/types'
import Button from '../../ui/Button'

export default function ExercisePicker({
  exercises,
  onPick,
  onClose
}: {
  exercises: Exercise[]
  onPick: (e: Exercise) => void
  onClose: () => void
}) {
  const [category, setCategory] = useState<ExerciseCategory | 'all'>('all')
  return <section aria-label="種目を選択" className="space-y-2 rounded bg-slate-800 p-3">
    <h2 className="text-sm font-bold text-slate-400">種目を選択</h2>
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>すべて</Button>
      {(Object.keys(CATEGORY_LABELS) as ExerciseCategory[]).map(c => <Button key={c} variant="secondary"
        aria-pressed={category === c} onClick={() => setCategory(c)}>
        {CATEGORY_LABELS[c]}
      </Button>)}
    </div>
    <ul className="divide-y divide-slate-700">
      {exercises.filter(e => !e.archived && (category === 'all' || e.category === category)).map(e => <li key={e.id}>
        <button className="min-h-11 w-full rounded px-2 text-left active:bg-slate-700" onClick={() => onPick(e)}>
          {e.name}
        </button>
      </li>)}
    </ul>
    <Button variant="secondary" onClick={onClose}>閉じる</Button>
  </section>
}
