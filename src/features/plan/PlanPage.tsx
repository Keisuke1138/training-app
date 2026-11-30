import { useStableValue } from '../../ui/useStableValue'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { listExercises } from '../../data/exercises'
import { applyPreset, deleteRoutine, getSchedule, listRoutines, setScheduleDay } from '../../data/routines'
import Button from '../../ui/Button'
import Card from '../../ui/Card'
import ConfirmDialog from '../../ui/ConfirmDialog'
import SectionHeading from '../../ui/SectionHeading'
import PresetPicker from './PresetPicker'
import RoutineItems from './RoutineItems'

const days = ['月', '火', '水', '木', '金', '土', '日']

export default function PlanPage() {
  const latest = useLiveQuery(async () => ({
    routines: await listRoutines(),
    schedule: await getSchedule(),
    exercises: await listExercises({ includeArchived: true })
  }), [])
  const data = useStableValue(latest)
  const [picker, setPicker] = useState(false)
  const [preset, setPreset] = useState('')
  const [deleting, setDeleting] = useState('')
  const [error, setError] = useState('')
  const selectPreset = (key: string) => {
    if (data?.routines.length) setPreset(key)
    else void applyPreset(key).catch(e => setError(e.message))
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">プラン</h1>
      <Link className="inline-flex min-h-11 items-center text-emerald-400" to="/focus">部位から選ぶ</Link>
      {data && <>
      {error && <p role="alert">{error}</p>}
      {(!data.routines.length || picker) && <PresetPicker onSelect={selectPreset} />}
      <section className="space-y-2">
        <SectionHeading>週間スケジュール</SectionHeading>
        {days.map((day, index) => (
          <label key={day} className="flex items-center gap-3">
            <span className="w-10">{day}曜</span>
            <select
              aria-label={`${day}曜のメニュー`}
              className="min-h-11 flex-1 rounded bg-slate-700 px-3"
              value={data.schedule.find(entry => entry.weekday === index)?.routineId ?? ''}
              onChange={event => void setScheduleDay(index, event.target.value || null)
                .catch(e => setError(e.message))}
            >
              <option value="">休養日</option>
              {data.routines.map(routine => <option key={routine.id} value={routine.id}>{routine.name}</option>)}
            </select>
          </label>
        ))}
      </section>
      <section className="space-y-2">
        <SectionHeading>メニュー</SectionHeading>
        {data.routines.map(routine => (
          <Card key={routine.id}>
            <h3 className="font-bold">{routine.name}</h3>
            <RoutineItems routine={routine} exercises={data.exercises} />
            <div className="flex gap-2">
              <Link
                className="inline-flex min-h-11 items-center rounded-lg bg-slate-700 px-4"
                to={`/plan/routines/${routine.id}`}
              >
                編集
              </Link>
              <Button variant="secondary" onClick={() => setDeleting(routine.id)}>削除</Button>
            </div>
          </Card>
        ))}
        <Link className="inline-flex min-h-11 items-center text-emerald-400" to="/plan/routines/new">
          メニューを追加
        </Link>
      </section>
      {data.routines.length > 0 && (
        <Button variant="secondary" onClick={() => setPicker(true)}>おすすめプランを選び直す</Button>
      )}
      <ConfirmDialog
        open={!!deleting}
        title="メニューを削除"
        message="このメニューを削除しますか？"
        confirmLabel="削除する"
        onCancel={() => setDeleting('')}
        onConfirm={() => void deleteRoutine(deleting).then(() => setDeleting('')).catch(e => setError(e.message))}
      />
      </>}
      <ConfirmDialog
        open={!!preset}
        title="プランを選び直す"
        message="現在のメニューとスケジュールを置き換えますか？"
        confirmLabel="置き換える"
        onCancel={() => setPreset('')}
        onConfirm={() => void applyPreset(preset).then(() => {
          setPreset('')
          setPicker(false)
        }).catch(e => setError(e.message))}
      />
    </div>
  )
}
