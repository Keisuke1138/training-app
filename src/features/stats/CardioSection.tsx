import { weeklyCardioKm } from '../../domain/stats'
import type { SetRecord, Workout } from '../../domain/types'
import BarChart from '../../ui/charts/BarChart'
import SectionHeading from '../../ui/SectionHeading'

export default function CardioSection({ workouts, sets, now, target }: {
  workouts: Workout[]; sets: SetRecord[]; now: Date; target?: number
}) {
  const weeks = weeklyCardioKm(workouts, sets, now)
  const finishedIds = new Set(workouts.filter(workout => workout.endedAt !== null).map(workout => workout.id))
  const hasDistance = sets.some(set => finishedIds.has(set.workoutId) && set.distanceKm !== undefined)
  return <section aria-label="有酸素" className="space-y-2 rounded-xl bg-slate-800 p-4">
    <SectionHeading>有酸素</SectionHeading>
    {hasDistance ? <BarChart points={weeks.map(week => ({ label: `${week.label}〜`, value: week.value }))}
      format={value => `${value} km`} ariaLabel="週ごとの有酸素の距離"
      target={target === undefined ? undefined : { value: target, label: `目標 ${target} km` }} />
      : <p>有酸素運動を記録するとグラフが表示されます</p>}
  </section>
}
