import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { latestBodyLog } from '../../data/body'
import { getSettings } from '../../data/settings'
import { getActiveWorkout, listAllSets, listFinishedWorkouts } from '../../data/workouts'
import { bmi, daysUntil, toDateKey, weeklyProgress, weightToGo, workoutDurationSec } from '../../domain/calc'
import { formatDate, formatDuration } from '../../domain/format'
import Button from '../../ui/Button'
import SectionHeading from '../../ui/SectionHeading'
import WeightEntry from '../body/WeightEntry'

export default function HomePage() {
  const navigate = useNavigate()
  const data = useLiveQuery(async () => ({
    body: await latestBodyLog(),
    settings: await getSettings(),
    active: await getActiveWorkout(),
    workouts: await listFinishedWorkouts(),
    sets: await listAllSets()
  }), [])
  const [now] = useState(() => new Date())
  const today = toDateKey(now)
  if (!data) return null
  const {
    body,
    settings,
    workouts,
    sets
  } = data
  const week = weeklyProgress(workouts, sets, now)
  const diff = body && settings.targetWeightKg !== undefined ? weightToGo(body.weightKg,
    settings.targetWeightKg) : undefined
  const days = settings.targetDate ? daysUntil(settings.targetDate, today) : undefined
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">ホーム</h1>
    <Button className="w-full text-lg font-bold py-4" onClick={() => navigate('/session')}>
      {data.active ? 'トレーニングを再開' : 'トレーニング開始'}
    </Button>
    <section aria-label="体重" className="space-y-2 rounded-xl bg-slate-800 p-4">
      <SectionHeading>体重</SectionHeading>
      {body ? <p className="text-3xl font-bold">
        {body.weightKg}{' kg'}
      </p> : <p>まだ記録がありません</p>}
      {body && settings.heightCm !== undefined && <p>
        BMI{' '}
        {bmi(body.weightKg, settings.heightCm)}
      </p>}
      {diff !== undefined && <p>
        {diff === 0 ? '目標達成' : `目標まであと ${Math.abs(diff)} kg`}
      </p>}
      {days !== undefined && <p>
        {days >= 0 ? `期限まであと ${days} 日` : '期限を過ぎています'}
      </p>}
      <WeightEntry date={today} initial={body?.date === today ? body.weightKg : undefined} />
      <Link className="inline-flex min-h-11 items-center text-emerald-400" to="/body">体重の一覧</Link>
    </section>
    <section aria-label="今週" className="rounded-xl bg-slate-800 p-4">
      <SectionHeading>今週</SectionHeading>
      <p>
        トレーニング{' '}
        {week.workoutCount}
        {settings.weeklyWorkoutTarget !== undefined && ` / ${settings.weeklyWorkoutTarget}`}
        {' 回'}
      </p>
      <p>
        有酸素{' '}
        {Number(week.cardioKm.toFixed(2))}
        {settings.weeklyCardioKmTarget !== undefined && ` / ${settings.weeklyCardioKmTarget}`}
        {' km'}
      </p>
    </section>
    <section>
      <SectionHeading>最近の記録</SectionHeading>
      <ul className="space-y-2">
        {workouts.slice(0, 5).map(w => <li key={w.id}>
          <Link className="flex min-h-11 items-center justify-between gap-3 rounded bg-slate-800 p-3"
            to={`/history/${w.id}`}>
            <span>{formatDate(w.startedAt)}</span>
            <span className="flex gap-3 text-sm text-slate-400">
            <span>
            {new Set(sets.filter(s => s.workoutId === w.id).map(s => s.exerciseId)).size}
            種目</span>
            <span>            {formatDuration(workoutDurationSec(w) ?? 0)}</span>
          </span>
          </Link>
        </li>)}
      </ul>
    </section>
  </div>
}
