import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { listAllSets, listFinishedWorkouts } from '../../data/workouts'
import { workoutDurationSec } from '../../domain/calc'
import { formatDate, formatDuration } from '../../domain/format'

export default function HistoryPage() {
  const data = useLiveQuery(async () => ({
    workouts: await listFinishedWorkouts(),
    sets: await listAllSets()
  }), [])
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">履歴</h1>
    {data && (data.workouts.length === 0 ? <p>まだ記録がありません</p> : <ul className="space-y-2">
      {data.workouts.map(w => <li key={w.id}>
        <Link className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-slate-800 p-4"
          to={`/history/${w.id}`}>
          <span>{formatDate(w.startedAt)}</span>
          <span className="flex gap-3 text-sm text-slate-400">
          <span>{new Set(data.sets.filter(s => s.workoutId === w.id).map(s => s.exerciseId)).size}
          種目</span>
            <span>          {formatDuration(workoutDurationSec(w) ?? 0)}</span>
          </span>
        </Link>
      </li>)}
    </ul>)}
  </div>
}
