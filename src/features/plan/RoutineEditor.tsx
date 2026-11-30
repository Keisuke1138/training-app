import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveRoutine } from '../../data/routines'
import type { Exercise, Routine, RoutineItem } from '../../domain/types'
import Button from '../../ui/Button'
import SectionHeading from '../../ui/SectionHeading'
import RoutineItemEditor, { type ItemFields } from './RoutineItemEditor'

export default function RoutineEditor({ routine, exercises }: { routine?: Routine; exercises: Exercise[] }) {
  const navigate = useNavigate()
  const [name, setName] = useState(routine?.name ?? '')
  const [items, setItems] = useState<ItemFields[]>(() => (routine?.items ?? []).map(item => {
    const exercise = exercises.find(value => value.id === item.exerciseId)
    return {
      exerciseId: item.exerciseId,
      sets: String(item.sets),
      reps: item.reps?.toString() ?? '',
      distance: item.distanceKm?.toString() ?? '',
      duration: item.durationSec === undefined ? '' : String(exercise?.type === 'distance'
        ? item.durationSec / 60 : item.durationSec)
    }
  }))
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const number = (value: string) => value.trim() ? Number(value) : undefined
    const values: RoutineItem[] = items.map(item => {
      const type = exercises.find(exercise => exercise.id === item.exerciseId)?.type
      return {
        exerciseId: item.exerciseId,
        sets: Number(item.sets),
        ...(type === 'reps' ? { reps: number(item.reps) } : {}),
        ...(type === 'duration' ? { durationSec: number(item.duration) } : {}),
        ...(type === 'distance' ? {
          distanceKm: number(item.distance),
          durationSec: number(item.duration) === undefined ? undefined : Math.round(Number(item.duration) * 60)
        } : {})
      }
    })
    try {
      await saveRoutine({ id: routine?.id, name, items: values })
      navigate('/plan')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }
  return (
    <form className="space-y-4" onSubmit={event => void submit(event)}>
      <h1 className="text-xl font-bold">メニュー編集</h1>
      <label className="block">
        メニュー名
        <input className="block min-h-11 w-full rounded bg-slate-700 px-3" value={name}
          onChange={event => setName(event.target.value)} />
      </label>
      <SectionHeading>種目</SectionHeading>
      {items.map((item, index) => {
        const exercise = exercises.find(value => value.id === item.exerciseId)
        return exercise ? (
          <RoutineItemEditor
            key={`${item.exerciseId}-${index}`}
            exercise={exercise}
            item={item}
            onChange={value => setItems(old => old.map((entry, i) => i === index ? value : entry))}
            onRemove={() => setItems(old => old.filter((_, i) => i !== index))}
            onMove={direction => setItems(old => {
              const next = [...old]
              const destination = index + direction
              if (destination >= 0 && destination < next.length) {
                [next[index], next[destination]] = [next[destination], next[index]]
              }
              return next
            })}
          />
        ) : null
      })}
      <label className="block">
        追加する種目
        <select className="block min-h-11 w-full rounded bg-slate-700 px-3" value={selected}
          onChange={event => setSelected(event.target.value)}>
          <option value="">種目を選択</option>
          {exercises.filter(exercise => !exercise.archived && !items.some(item => item.exerciseId === exercise.id))
            .map(exercise => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
        </select>
      </label>
      <Button type="button" variant="secondary" disabled={!selected} onClick={() => {
        setItems(old => [...old, { exerciseId: selected, sets: '3', reps: '', duration: '', distance: '' }])
        setSelected('')
      }}>種目を追加</Button>
      {error && <p role="alert" className="text-rose-400">{error}</p>}
      <div><Button type="submit">保存</Button></div>
    </form>
  )
}

