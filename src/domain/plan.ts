import { startOfWeek, toDateKey } from './calc'
import { formatDuration } from './format'
import type { ExerciseType, Routine, RoutineItem, ScheduleEntry, SetRecord, SetValues, Workout } from './types'

export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7
}

export function todayPlan(schedule: ScheduleEntry[], routines: Routine[], workouts: Workout[], now: Date): {
  status: 'none' | 'rest' | 'todo' | 'done'
  routine?: Routine
} {
  if (!schedule.length) return { status: 'none' }
  const entry = schedule.find((day) => day.weekday === weekdayIndex(now))
  const routine = routines.find((item) => item.id === entry?.routineId)
  if (!routine) return { status: 'rest' }
  const done = workouts.some((workout) => workout.endedAt !== null && workout.routineId === routine.id &&
    toDateKey(new Date(workout.startedAt)) === toDateKey(now))
  return { status: done ? 'done' : 'todo', routine }
}

export function weeklyPlanProgress(schedule: ScheduleEntry[], workouts: Workout[], now: Date): {
  planned: number
  done: number
} {
  const monday = startOfWeek(now)
  const done = schedule.filter((entry) => {
    const date = new Date(monday)
    date.setDate(date.getDate() + entry.weekday)
    return workouts.some((workout) => workout.endedAt !== null && workout.routineId === entry.routineId &&
      toDateKey(new Date(workout.startedAt)) === toDateKey(date))
  }).length
  return { planned: schedule.length, done }
}

export function formatTarget(type: ExerciseType, item: RoutineItem): string {
  let value = `${item.reps}回`
  if (type === 'duration') value = `${item.durationSec}秒`
  if (type === 'distance') value = `${item.distanceKm} km / ${formatDuration(item.durationSec ?? 0)}`
  return `${item.sets}セット × ${value}`
}

export function initialSetValues(
  previous: SetRecord | undefined,
  last: SetRecord | undefined,
  target: RoutineItem | undefined,
): SetValues {
  const source: SetValues | undefined = previous ?? last ?? target
  if (!source) return {}
  const values: SetValues = {}
  for (const key of ['reps', 'load', 'distanceKm', 'durationSec', 'speedKmh', 'inclinePct'] as const) {
    if (key in source && source[key] !== undefined) {
      Object.assign(values, { [key]: source[key] })
    }
  }
  return values
}
