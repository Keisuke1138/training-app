import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { listExercises } from '../../data/exercises'
import { getSettings } from '../../data/settings'
import { addSet, deleteSet, finishWorkout, getPreviousSets, listSets, startWorkout, updateSet,
  updateWorkoutNote } from '../../data/workouts'
import type { Exercise, SetRecord, Workout } from '../../domain/types'
import { formatSet } from '../../domain/format'
import Button from '../../ui/Button'
import SetRow from '../../ui/SetRow'
import ExercisePicker from './ExercisePicker'
import SetForm from './SetForm'
import RestTimer from './RestTimer'

function ExerciseBlock({
  exercise,
  workout,
  sets,
  onSaved
}: {
  exercise: Exercise
  workout: Workout
  sets: SetRecord[]
  onSaved: () => void
}) {
  const previous = useLiveQuery(() => getPreviousSets(exercise.id, workout.id), [exercise.id, workout.id])
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [optimisticCount, setOptimisticCount] = useState(0)
  if (!previous) return <section>
    <h2>
      {exercise.name}
    </h2>
  </section>
  return <section className="space-y-3 rounded-xl bg-slate-800 p-4">
    <h2 className="text-lg font-bold">
      {exercise.name}
    </h2>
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
    <SetForm type={exercise.type} initial={previous[Math.max(sets.length,
      optimisticCount)] ?? sets.at(-1) ?? {}} submitLabel="セット追加" onSubmit={async v => {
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

export default function SessionPage() {
  const navigate = useNavigate()
  const [workout, setWorkout] = useState<Workout>()
  const [picked, setPicked] = useState<string[]>([])
  const [picker, setPicker] = useState(false)
  const [key, setKey] = useState(0)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    startWorkout().then(w => {
      if (active) {
        setWorkout(w)
        setNote(w.note)
      }
    }).catch(e => setError(e.message))
    return () => {
      active = false
    }
  }, [])
  const sets = useLiveQuery(() => workout ? listSets(workout.id) : Promise.resolve([]), [workout?.id]) ?? []
  const exercises = useLiveQuery(() => listExercises({
    includeArchived: true
  }), []) ?? []
  const settings = useLiveQuery(() => getSettings(), [])
  const ids = [...new Set([...sets.map(s => s.exerciseId), ...picked])]
  return <div className="space-y-4 pb-40">
    <h1 className="text-xl font-bold">記録中</h1>
    {error && <p role="alert">
      {error}
    </p>}
    <label className="block">
      メモ
      <textarea aria-label="メモ" className="block min-h-11 w-full rounded bg-slate-700 p-2" value={note}
        onChange={e => setNote(e.target.value)} onBlur={() => {
        if (workout) void updateWorkoutNote(workout.id, note).catch(e => setError(e.message))
      }} />
    </label>
    {workout && ids.map(id => {
      const exercise = exercises.find(e => e.id === id)
      return exercise ? <ExerciseBlock key={id} exercise={exercise} workout={workout} sets={sets.filter(s =>
        s.exerciseId === id)} onSaved={() => setKey(k => k + 1)} /> : null
    })}
    <div className="flex flex-col gap-2">
      <Button className="w-full" onClick={() => setPicker(true)}>種目を追加</Button>
    {picker && <ExercisePicker exercises={exercises} onPick={e => {
      setPicked(ids => [...new Set([...ids, e.id])])
      setPicker(false)
    }} onClose={() => setPicker(false)} />}
    <Button className="w-full" variant="secondary" onClick={() => {
      if (workout) void finishWorkout(workout.id).then(() => navigate('/')).catch(e => setError(e.message))
    }}>終了</Button>
    </div>
    <RestTimer seconds={settings?.restTimerSec ?? 60} startKey={key} />
  </div>
}
