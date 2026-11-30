import { partBalance } from '../../domain/stats'
import type { Exercise, SetRecord, Workout } from '../../domain/types'
import HBarChart from '../../ui/charts/HBarChart'
import SectionHeading from '../../ui/SectionHeading'

export default function BalanceSection({ exercises, workouts, sets, now }: {
  exercises: Exercise[]; workouts: Workout[]; sets: SetRecord[]; now: Date
}) {
  const balance = partBalance(exercises, workouts, sets, now)
  return <section aria-label="部位バランス" className="space-y-2 rounded-xl bg-slate-800 p-4">
    <SectionHeading>部位バランス</SectionHeading>
    {balance.some(part => part.sets > 0) ? <HBarChart
      points={balance.map(part => ({ label: part.label, value: part.sets }))}
      format={value => `${value} セット`} ariaLabel="直近4週間の部位バランス" />
      : <p>直近4週間の記録がありません</p>}
  </section>
}
