import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toDateKey } from '../../domain/calc'
import { weightChange, weightSeries } from '../../domain/stats'
import type { WeightRange } from '../../domain/stats'
import type { BodyLog } from '../../domain/types'
import LineChart from '../../ui/charts/LineChart'
import SectionHeading from '../../ui/SectionHeading'

const signed = (change: number) => change === 0 ? '±0' : `${change > 0 ? '+' : '−'}${Math.abs(change).toFixed(1)}`

export default function WeightSection({ logs, now, target }: { logs: BodyLog[]; now: Date; target?: number }) {
  const [range, setRange] = useState<WeightRange>('3m')
  const series = weightSeries(logs, range, toDateKey(now))
  const latest = series.at(-1)
  const change = weightChange(series)
  const ranges: Array<[WeightRange, string]> = [['1m', '1か月'], ['3m', '3か月'], ['all', '全期間']]
  return <section aria-label="体重" className="space-y-2 rounded-xl bg-slate-800 p-4">
    <SectionHeading>体重</SectionHeading>
    <div className="flex gap-2">
      {ranges.map(([value, label]) => <button key={value} type="button" aria-pressed={range === value}
        onClick={() => setRange(value)} className="min-h-11 rounded px-3 aria-pressed:bg-slate-600">{label}</button>)}
    </div>
    {latest ? <>
      <LineChart points={series.map(log => {
        const [, month, day] = log.date.split('-').map(Number)
        return { label: `${month}/${day}`, value: log.weightKg }
      })} format={value => `${value} kg`} ariaLabel={`体重の推移。最新 ${latest.weightKg} kg`}
      target={target === undefined ? undefined : { value: target, label: `目標 ${target} kg` }} />
      <p>最新 {latest.weightKg} kg</p>
      {change !== null && <p>期間内の変化 {signed(change)} kg</p>}
    </> : <p>体重を記録するとグラフが表示されます</p>}
    <Link className="inline-flex min-h-11 items-center text-emerald-400" to="/body">体重の一覧</Link>
  </section>
}
