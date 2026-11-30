import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { addExercise, listExercises, renameExercise, setExerciseArchived } from '../../data/exercises'
import { formatMuscles, musclesOf } from '../../domain/muscles'
import { CATEGORY_LABELS, TYPE_LABELS } from '../../domain/types'
import type { Exercise, ExerciseCategory, ExerciseType } from '../../domain/types'
import Button from '../../ui/Button'
import SectionHeading from '../../ui/SectionHeading'

export default function ExercisesPage() {
  const exercises = useLiveQuery(() => listExercises({
    includeArchived: true
  }), []) ?? []
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState<ExerciseCategory>('bodyweight')
  const [type, setType] = useState<ExerciseType>('reps')
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [error, setError] = useState('')
  const [restoring, setRestoring] = useState<string[]>([])
  async function run(action: () => Promise<unknown>, success?: () => void) {
    try {
      await action()
      setError('')
      success?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  function row(e: Exercise) {
    const muscleText = formatMuscles(musclesOf(e) ?? { primary: [], secondary: [] })
    return <li key={e.id} className="rounded bg-slate-800 p-3 space-y-2">
    {editing === e.id ? <>
      <input aria-label="種目名" className="min-h-11 bg-slate-700" value={editName} onChange={x =>
        setEditName(x.target.value)} />
      <Button onClick={() => void run(() => renameExercise(e.id, editName), () => setEditing(null))}>保存</Button>
    </> : <>
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{e.name}</span>
        <span className="rounded bg-slate-700 px-2 py-1 text-xs text-slate-300">{TYPE_LABELS[e.type]}</span>
      </div>
      {muscleText && <p className="text-sm text-slate-400">{muscleText}</p>}
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => {
            setEditing(e.id)
            setEditName(e.name)
          }}>名前変更</Button>
        <Button variant="secondary" onClick={() => {
            if (e.archived) setRestoring(ids => [...ids, e.id])
            void setExerciseArchived(e.id, !e.archived).then(() => setRestoring(ids => ids.filter(id => id !==
              e.id))).catch(err => {
              setRestoring(ids => ids.filter(id => id !== e.id))
              setError(err instanceof Error ? err.message : String(err))
            })
          }}>
          {e.archived ? '復元' : 'アーカイブ'}
        </Button>
      </div>
    </>}
  </li>
  }
  const archived = exercises.filter(e => e.archived && !restoring.includes(e.id))
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">種目</h1>
    <Button onClick={() => setAdding(!adding)}>種目を追加</Button>
    {adding && <form className="space-y-2" onSubmit={e => {
      e.preventDefault()
      void run(() => addExercise({
        name,
        category,
        type
      }), () => {
        setName('')
        setAdding(false)
      })
    }}>
      <input aria-label="種目名" className="min-h-11 w-full rounded bg-slate-700 px-3" value={name} onChange={e =>
        setName(e.target.value)} />
      <select aria-label="カテゴリ" className="min-h-11 bg-slate-700" value={category} onChange={e =>
        setCategory(e.target.value as ExerciseCategory)}>
        {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>
          {v}
        </option>)}
      </select>
      <select aria-label="記録タイプ" className="min-h-11 bg-slate-700" value={type} onChange={e =>
        setType(e.target.value as ExerciseType)}>
        {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>
          {v}
        </option>)}
      </select>
      <Button type="submit">追加</Button>
    </form>}
    {error && <p role="alert">
      {error}
    </p>}
    {(Object.keys(CATEGORY_LABELS) as ExerciseCategory[]).map(c => {
      const items = exercises.filter(e => !e.archived && e.category === c)
      return items.length ? <section key={c}>
      <SectionHeading>{CATEGORY_LABELS[c]}</SectionHeading>
      <ul className="space-y-2">
        {items.map(row)}
      </ul>
    </section> : null
    })}
    {archived.length > 0 && <section aria-label="アーカイブ済み" className="opacity-70">
      <SectionHeading>アーカイブ済み</SectionHeading>
      <ul className="space-y-2">
        {archived.map(row)}
      </ul>
    </section>}
  </div>
}
