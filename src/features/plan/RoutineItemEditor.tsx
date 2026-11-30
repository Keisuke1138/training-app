import type { Exercise } from '../../domain/types'
import Button from '../../ui/Button'
import NumberField from '../../ui/NumberField'

export type ItemFields = {
  exerciseId: string
  sets: string
  reps: string
  duration: string
  distance: string
}

export default function RoutineItemEditor({ exercise, item, onChange, onMove, onRemove }: {
  exercise: Exercise
  item: ItemFields
  onChange: (item: ItemFields) => void
  onMove: (direction: number) => void
  onRemove: () => void
}) {
  const field = (key: keyof ItemFields, label: string) => (
    <NumberField label={label} value={item[key]} onChange={value => onChange({ ...item, [key]: value })} />
  )
  return (
    <div className="space-y-2 rounded-xl bg-slate-800 p-4">
      <h3 className="font-bold">{exercise.name}</h3>
      {field('sets', 'セット数')}
      {exercise.type === 'reps' && field('reps', '回数')}
      {exercise.type === 'duration' && field('duration', '秒')}
      {exercise.type === 'distance' && field('distance', '距離 (km)')}
      {exercise.type === 'distance' && field('duration', '時間 (分)')}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => onMove(-1)}>上へ</Button>
        <Button type="button" variant="secondary" onClick={() => onMove(1)}>下へ</Button>
        <Button type="button" variant="secondary" onClick={onRemove}>削除</Button>
      </div>
    </div>
  )
}
