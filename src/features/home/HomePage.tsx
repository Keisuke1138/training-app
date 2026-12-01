import { useStableValue } from '../../ui/useStableValue'
import { listExercises } from '../../data/exercises'
import { getSchedule, listRoutines } from '../../data/routines'
import { todayPlan, weeklyPlanProgress } from '../../domain/plan'
import { startWorkout } from '../../data/workouts'
import RoutineItems from '../plan/RoutineItems'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { listBodyLogs } from '../../data/body'
import { getSettings } from '../../data/settings'
import { getActiveWorkout, listAllSets, listFinishedWorkouts } from '../../data/workouts'
import { bmi, daysUntil, toDateKey, weeklyProgress, weightToGo, workoutDurationSec } from '../../domain/calc'
import { activeDateKeys, currentStreak } from '../../domain/stats'
import { formatDate, formatDuration } from '../../domain/format'
import Button from '../../ui/Button'
import SectionHeading from '../../ui/SectionHeading'
import { buildAdvice } from '../../domain/coach'
import AdviceList from '../coach/AdviceList'
import WeightEntry from '../body/WeightEntry'

export default function HomePage() {
  const navigate = useNavigate()
  const latest = useLiveQuery(async () => ({
    routines: await listRoutines(),
    schedule: await getSchedule(),
    exercises: await listExercises({ includeArchived: true }),
    bodyLogs: await listBodyLogs(),
    settings: await getSettings(),
    active: await getActiveWorkout(),
    workouts: await listFinishedWorkouts(),
    sets: await listAllSets()
  }), [])
  const data = useStableValue(latest)
  const [now] = useState(() => new Date())
  const today = toDateKey(now)
  const {
    settings,
    workouts,
    sets
  } = data ?? { settings: {}, workouts: [], sets: [] }
  const body = data?.bodyLogs[0]
  const advice = data ? buildAdvice({ ...data, now }).slice(0, 3) : []
  const plan = todayPlan(data?.schedule ?? [], data?.routines ?? [], workouts, now)
  const progress = weeklyPlanProgress(data?.schedule ?? [], workouts, now)
  const week = weeklyProgress(workouts, sets, now)
  const streak = currentStreak(activeDateKeys(workouts), today)
  const diff = body && settings.targetWeightKg !== undefined ? weightToGo(body.weightKg,
    settings.targetWeightKg) : undefined
  const days = settings.targetDate ? daysUntil(settings.targetDate, today) : undefined
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">ホーム</h1>
    {data && <>
    {data.active && (
      <Button className="w-full" onClick={() => navigate('/session')}>トレーニングを再開</Button>
    )}
    <section className="space-y-2 rounded-xl bg-slate-800 p-4" aria-label="今日のメニュー">
      <SectionHeading>今日のメニュー</SectionHeading>
      {plan.status === 'none' && <Link to="/plan" className="inline-flex min-h-11 items-center text-emerald-400">
        プランを決める
      </Link>}
      {plan.status === 'rest' && <p>今日は休養日</p>}
      {plan.status === 'done' && <p>今日のメニューは完了</p>}
      {plan.status === 'todo' && plan.routine && (
        <>
          <p className="font-bold">{plan.routine.name}</p>
          <RoutineItems routine={plan.routine} exercises={data.exercises} />
          {!data.active && <Button onClick={() => void startWorkout(Date.now(), plan.routine?.id)
            .then(() => navigate('/session'))}>このメニューで開始</Button>}
        </>
      )}
    </section>
    <section aria-label="コーチから" className="space-y-2 rounded-xl bg-slate-800 p-4">
      <SectionHeading>コーチから</SectionHeading>
      {advice.length ? <AdviceList advice={advice} /> : <p>いまは特にありません。この調子で続けましょう</p>}
      <Link className="inline-flex min-h-11 items-center text-emerald-400" to="/coach">コーチのページ</Link>
    </section>
    <Link
      className="flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-500 bg-slate-700 px-4"
      to="/focus"
    >
      部位から選ぶ
    </Link>
    {!data.active && (
      <Button variant="secondary" className="w-full" onClick={() => navigate('/session')}>
        メニューなしで記録
      </Button>
    )}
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
      {streak > 0 && <p className="font-bold">連続 {streak} 日</p>}
      {data.schedule.length > 0 && <p>今週 {progress.done} / {progress.planned} 回</p>}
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
      <Link className="inline-flex min-h-11 items-center text-emerald-400" to="/stats">グラフを見る</Link>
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
    </>}
  </div>
}
