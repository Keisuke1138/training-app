import { useStableValue } from '../../ui/useStableValue'
import { listRoutines } from '../../data/routines'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { listExercises } from '../../data/exercises'
import {
  deleteSet, deleteWorkout, getWorkout, listAllSets, listFinishedWorkouts, listSets, updateSet, updateWorkoutNote
} from '../../data/workouts'
import { formatMetric, newRecords } from '../../domain/stats'
import { workoutDurationSec } from '../../domain/calc'
import { formatDate, formatDuration, formatSet } from '../../domain/format'
import Button from '../../ui/Button'
import SetRow from '../../ui/SetRow'
import ConfirmDialog from '../../ui/ConfirmDialog'
import SetForm from '../session/SetForm'

export default function WorkoutDetailPage() {
  const {
    workoutId = ''
  } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const latest = useLiveQuery(async () => ({
    routines: await listRoutines(),
    workout: await getWorkout(workoutId),
    sets: await listSets(workoutId),
    workouts: await listFinishedWorkouts(),
    allSets: await listAllSets(),
    exercises: await listExercises({
      includeArchived: true
    })
  }), [workoutId])
  const data = useStableValue(latest)
  const [note, setNote] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const [noteId, setNoteId] = useState('')
  if (data?.workout && data.workout.id !== noteId) {
    setNoteId(data.workout.id)
    setNote(data.workout.note)
  }
  // Every state renders the same wrapper and heading so the heading node survives the loading -> loaded switch.
  if (!data) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">ワークアウト詳細</h1>
      </div>
    )
  }
  if (!data.workout) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">ワークアウト詳細</h1>
        <p>記録が見つかりません</p>
      </div>
    )
  }
  const w = data.workout
  const ids = [...new Set(data.sets.map(s => s.exerciseId))]
  const records = newRecords(w.id, data.exercises, data.workouts, data.allSets)
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">ワークアウト詳細</h1>
    {location.state?.justFinished && <p>おつかれさまでした</p>}
    <p>
      {formatDate(w.startedAt)}{' '}
      {formatDuration(workoutDurationSec(w) ?? 0)}
    </p>
    {data.routines.find(r => r.id === w.routineId)?.name && (
      <p>{data.routines.find(r => r.id === w.routineId)?.name}</p>
    )}
    {error && <p role="alert">
      {error}
    </p>}
    {records.length > 0 && <section aria-label="自己ベスト更新"
      className="space-y-1 rounded-xl border border-emerald-400 bg-slate-800 p-4">
      <h2 className="font-bold">自己ベスト更新</h2>
      <ul>
        {records.map(({ exercise, value, previous }) => <li key={exercise.id}>
          {exercise.name} {formatMetric(exercise.type, value)}（これまで {formatMetric(exercise.type, previous)}）
        </li>)}
      </ul>
    </section>}
    {ids.map(id => {
      const exercise = data.exercises.find(e => e.id === id)
      if (!exercise) return null
      return <section key={id} className="space-y-2 rounded bg-slate-800 p-4">
      <h2>
        {exercise.name}
      </h2>
      <ul>
        {data.sets.filter(s => s.exerciseId === id).map((s, index) => <li key={s.id} className="py-2">
          {editing === s.id ? <SetForm type={exercise.type} initial={s} submitLabel="保存" onSubmit={async v => {
              await updateSet(s.id, v)
              setEditing(null)
            }} onCancel={() => setEditing(null)} /> : <SetRow
            number={index + 1}
            value={formatSet(exercise.type, s)}
            onEdit={() => setEditing(s.id)}
            onDelete={() => void deleteSet(s.id).catch(e => setError(e.message))}
          />}
        </li>)}
      </ul>
    </section>
    })}
    <label className="block">
      メモ
      <textarea aria-label="メモ" className="block min-h-11 w-full rounded bg-slate-700" value={note}
        onChange={e => setNote(e.target.value)} onBlur={() => void updateWorkoutNote(w.id,
          note).catch(e => setError(e.message))} />
    </label>
    <Button variant="danger" onClick={() => setConfirm(true)}>このワークアウトを削除</Button>
    <ConfirmDialog open={confirm} title="ワークアウトを削除" message="この記録を削除しますか？" confirmLabel="削除する" onCancel={() =>
      setConfirm(false)} onConfirm={() => {
      void deleteWorkout(w.id).then(() => navigate('/history')).catch(e => {
        setConfirm(false)
        setError(e.message)
      })
    }} />
  </div>
}
