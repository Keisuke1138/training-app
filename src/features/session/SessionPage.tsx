import { useStableValue } from '../../ui/useStableValue'
import { getRoutine } from '../../data/routines'
import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { listExercises } from '../../data/exercises'
import { getSettings } from '../../data/settings'
import { finishWorkout, listSets, startWorkout, updateWorkoutNote } from '../../data/workouts'
import type { Workout } from '../../domain/types'
import Button from '../../ui/Button'
import ExercisePicker from './ExercisePicker'
import ExerciseBlock from './ExerciseBlock'
import RestTimer from './RestTimer'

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
  const latestSets = useLiveQuery(() => workout ? listSets(workout.id) : Promise.resolve([]), [workout?.id])
  const sets = useStableValue(latestSets) ?? []
  const latestExercises = useLiveQuery(() => listExercises({ includeArchived: true }), [])
  const exercises = useStableValue(latestExercises) ?? []
  const latestRoutine = useLiveQuery(() => workout?.routineId ? getRoutine(workout.routineId) : Promise.resolve(null),
    [workout?.routineId])
  const routine = useStableValue(latestRoutine)
  const settings = useLiveQuery(() => getSettings(), [])
  const ids = [...new Set([
    ...(routine?.items.map(item => item.exerciseId) ?? []),
    ...sets.map(s => s.exerciseId),
    ...picked
  ])]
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
      return exercise ? <ExerciseBlock
        key={id}
        exercise={exercise}
        workout={workout}
        sets={sets.filter(s => s.exerciseId === id)}
        target={routine?.items.find(item => item.exerciseId === id)}
        onSaved={() => setKey(k => k + 1)}
      /> : null
    })}
    <div className="flex flex-col gap-2">
      <Button className="w-full" onClick={() => setPicker(true)}>種目を追加</Button>
    {picker && <ExercisePicker exercises={exercises} onPick={e => {
      setPicked(ids => [...new Set([...ids, e.id])])
      setPicker(false)
    }} onClose={() => setPicker(false)} />}
    <Button className="w-full" variant="secondary" onClick={() => {
      if (workout) void finishWorkout(workout.id).then(saved => {
        navigate(saved ? `/history/${workout.id}` : '/', saved ? { state: { justFinished: true } } : undefined)
      }).catch(e => setError(e.message))
    }}>終了</Button>
    </div>
    <RestTimer seconds={settings?.restTimerSec ?? 60} startKey={key} />
  </div>
}
