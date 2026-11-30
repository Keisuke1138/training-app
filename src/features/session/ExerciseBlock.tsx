import { useStableValue } from '../../ui/useStableValue'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { addSet, deleteSet, getPreviousSets, updateSet } from '../../data/workouts'
import { formatTarget, initialSetValues } from '../../domain/plan'
import { formatMuscles, musclesOf } from '../../domain/muscles'
import { formatSet } from '../../domain/format'
import type { Exercise, RoutineItem, SetRecord, Workout } from '../../domain/types'
import SetRow from '../../ui/SetRow'
import SetForm from './SetForm'
import Button from '../../ui/Button'
import GuidedSet from '../guide/GuidedSet'

export default function ExerciseBlock({
  exercise,
  workout,
  sets,
  onSaved,
  target
}: {
  exercise: Exercise
  workout: Workout
  sets: SetRecord[]
  onSaved: () => void
  target?: RoutineItem
}) {
  const muscleText = formatMuscles(musclesOf(exercise) ?? { primary: [], secondary: [] })
  const latestPrevious = useLiveQuery(() => getPreviousSets(exercise.id, workout.id), [exercise.id, workout.id])
  const previous = useStableValue(latestPrevious)
  const [editing, setEditing] = useState<string | null>(null)
  const [guiding, setGuiding] = useState(false)
  const [error, setError] = useState('')
  const [optimisticCount, setOptimisticCount] = useState(0)
  if (!previous) return <section>
    <h2>
      {exercise.name}
    </h2>
  </section>
  return <section className="space-y-3 rounded-xl bg-slate-800 p-4">
    <div className="flex items-start justify-between gap-3">
      <h2 className="min-w-0 break-words text-lg font-bold">{exercise.name}</h2>
      {target && (
        <p className="shrink-0 text-right text-slate-400">
          目標 {formatTarget(exercise.type, target)}
        </p>
      )}
    </div>
    {muscleText && <p className="text-sm text-slate-400">{muscleText}</p>}
    <section aria-label="前回" className="text-sm text-slate-400">
      <h3 className="mb-1 font-bold">前回</h3>
      {previous.length ? previous.map(s => <span className="mr-2 inline-block" key={s.id}>
        {formatSet(exercise.type, s)}
      </span>) : <p>前回の記録なし</p>}
    </section>
    <ul className="space-y-2">
      {sets.map((s, index) => <li key={s.id}>
        {editing === s.id ? <SetForm type={exercise.type} initial={s} submitLabel="保存" onSubmit={async v => {
          await updateSet(s.id, v)
          setEditing(null)
        }} onCancel={() => setEditing(null)} /> : <SetRow
          number={index + 1}
          value={formatSet(exercise.type, s)}
          onEdit={() => setEditing(s.id)}
          onDelete={() => void deleteSet(s.id).then(() => setOptimisticCount(n =>
            Math.max(0, n - 1))).catch(e => setError(e.message))}
        />}
      </li>)}
    </ul>
    {error && <p role="alert">
      {error}
    </p>}
    <Button variant="secondary" onClick={() => setGuiding(true)}>お手本と一緒に</Button>
    {guiding && (
      <GuidedSet
        exercise={exercise}
        setNumber={sets.length + 1}
        target={target}
        previous={previous[sets.length]}
        onSave={async values => {
          await addSet(workout.id, exercise.id, values)
          onSaved()
        }}
        onClose={() => setGuiding(false)}
      />
    )}
    <SetForm type={exercise.type} initial={initialSetValues(previous[Math.max(sets.length,
      optimisticCount)], sets.at(-1), target)} submitLabel="セット追加" onSubmit={async v => {
      setOptimisticCount(Math.max(sets.length, optimisticCount) + 1)
      try {
        await addSet(workout.id, exercise.id, v)
        onSaved()
      } catch (e) {
        setOptimisticCount(sets.length)
        throw e
      }
    }} />
  </section>
}

