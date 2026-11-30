import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { deleteBodyLog, listBodyLogs } from '../../data/body'
import { toDateKey } from '../../domain/calc'
import Button from '../../ui/Button'
import ConfirmDialog from '../../ui/ConfirmDialog'
import WeightEntry from './WeightEntry'

export default function BodyPage() {
  const logs = useLiveQuery(() => listBodyLogs(), []) ?? []
  const [date, setDate] = useState(() => toDateKey(new Date()))
  const [editing, setEditing] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState('')
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">体重</h1>
    <label>
      日付
      <input className="block min-h-11 rounded bg-slate-700" type="date" aria-label="日付" value={date}
        onChange={e => setDate(e.target.value)} />
    </label>
    <WeightEntry date={date} />
    <ul className="space-y-2">
      {logs.map(log => <li key={log.date} className="rounded bg-slate-800 p-3">
        <p>
          {log.date.slice(5).replace('-', '/')}{' '}
          {log.weightKg}{' '}
           kg
        </p>
        {editing === log.date ? <WeightEntry date={log.date} initial={log.weightKg} onSaved={() =>
          setEditing(null)} /> : <Button variant="secondary" onClick={() => setEditing(log.date)}>編集</Button>}
        <Button variant="danger" onClick={() => setDeleting(log.date)}>削除</Button>
      </li>)}
    </ul>
    {error && <p role="alert">
      {error}
    </p>}
    <ConfirmDialog open={deleting !== null} title="体重記録を削除" message="この記録を削除しますか？" confirmLabel="削除する"
      onCancel={() => setDeleting(null)} onConfirm={() => {
      if (deleting) void deleteBodyLog(deleting).then(() => setDeleting(null)).catch(e => {
        setDeleting(null)
        setError(e.message)
      })
    }} />
  </div>
}
