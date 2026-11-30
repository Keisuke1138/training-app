import type { Exercise, Routine } from '../../domain/types'
import { formatTarget } from '../../domain/plan'

export default function RoutineItems({ routine, exercises }: { routine: Routine; exercises: Exercise[] }) {
  return (
    <ul className="space-y-1">
      {routine.items.map((item, index) => {
        const exercise = exercises.find(value => value.id === item.exerciseId)
        return exercise ? (
          <li key={`${item.exerciseId}-${index}`} className="flex items-start justify-between gap-3">
            <span className="min-w-0 break-words">{exercise.name}</span>
            <span className="shrink-0 text-right text-slate-400">{formatTarget(exercise.type, item)}</span>
          </li>
        ) : null
      })}
    </ul>
  )
}
