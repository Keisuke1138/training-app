import { activeDateKeys, calendarWeeks, currentStreak, longestStreak, weeklyWorkoutCounts } from '../../domain/stats'
import { toDateKey } from '../../domain/calc'
import type { Workout } from '../../domain/types'
import BarChart from '../../ui/charts/BarChart'
import SectionHeading from '../../ui/SectionHeading'

export default function StreakSection({ workouts, now, target }: { workouts: Workout[]; now: Date; target?: number }) {
  const keys = activeDateKeys(workouts)
  const weeks = weeklyWorkoutCounts(workouts, now)
  return <section aria-label="継続" className="space-y-2 rounded-xl bg-slate-800 p-4">
    <SectionHeading>継続</SectionHeading>
    <p className="text-2xl font-bold">連続 {currentStreak(keys, toDateKey(now))} 日</p>
    <p>最長 {longestStreak(keys)} 日</p>
    <div className="grid grid-cols-7 gap-1 text-center text-sm">
      {'月火水木金土日'.split('').map(day => <span key={day} className="text-slate-400">{day}</span>)}
      {calendarWeeks(keys, now).flat().map(day => {
        const [, month, date] = day.date.split('-').map(Number)
        return <span key={day.date} aria-label={`${month}/${date} 運動${day.active ? 'あり' : 'なし'}`}
          className={`rounded p-1 ${day.active ? 'bg-emerald-400 text-slate-900' : 'bg-slate-700'} ${
            day.today ? 'ring-2 ring-slate-100' : ''} ${day.future ? 'opacity-40' : ''}`}>
          {day.day}
        </span>
      })}
    </div>
    {keys.size > 0 && <BarChart points={weeks.map(week => ({ label: `${week.label}〜`, value: week.value }))}
      format={value => `${value} 回`} ariaLabel="週ごとの回数"
      target={target === undefined ? undefined : { value: target, label: `目標 ${target} 回` }} />}
  </section>
}
