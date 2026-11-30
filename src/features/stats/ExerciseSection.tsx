import { useState } from 'react'
import { exercisesWithRecords, exerciseSeries, formatMetric, personalBest } from '../../domain/stats'
import { formatDuration } from '../../domain/format'
import type { Exercise, SetRecord, Workout } from '../../domain/types'
import LineChart from '../../ui/charts/LineChart'
import SectionHeading from '../../ui/SectionHeading'

const dateLabel = (at: number) => {
  const date = new Date(at)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

export default function ExerciseSection({ exercises, workouts, sets }: {
  exercises: Exercise[]; workouts: Workout[]; sets: SetRecord[]
}) {
  const [selected, setSelected] = useState('')
  const options = exercisesWithRecords(exercises, workouts, sets)
  const exercise = options.find(option => option.exercise.id === selected)?.exercise ?? options[0]?.exercise
  const series = exercise ? exerciseSeries(exercise, workouts, sets) : []
  const best = personalBest(series)
  return <section aria-label="種目ごとの伸び" className="space-y-2 rounded-xl bg-slate-800 p-4">
    <SectionHeading>種目ごとの伸び</SectionHeading>
    {exercise && best ? <>
      <select aria-label="種目" value={exercise.id} onChange={event => setSelected(event.target.value)}
        className="min-h-11 w-full rounded bg-slate-700 px-2">
        {options.map(option => <option key={option.exercise.id} value={option.exercise.id}>
          {option.exercise.name}
        </option>)}
      </select>
      <LineChart points={series.slice(-20).map(point => ({ label: dateLabel(point.at), value: point.value }))}
        format={value => formatMetric(exercise.type, value)} ariaLabel={`${exercise.name}の推移`}
        tickFormat={exercise.type === 'duration' ? formatDuration : undefined} />
      <p>自己ベスト {formatMetric(exercise.type, best.value)}（{dateLabel(best.at)}）</p>
      <p>記録 {series.length} 回</p>
    </> : <p>トレーニングを記録するとグラフが表示されます</p>}
  </section>
}
