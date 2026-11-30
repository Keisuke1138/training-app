import { startOfWeek, toDateKey } from './calc'
import { formatDuration } from './format'
import { BODY_PARTS, musclesOf } from './muscles'
import type { BodyPartKey } from './muscles'
import type { BodyLog, Exercise, ExerciseType, SetRecord, Workout } from './types'

const dateFromKey = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const shiftDays = (date: Date, days: number): Date => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function activeDateKeys(workouts: Workout[]): Set<string> {
  return new Set(workouts.filter((w) => w.endedAt !== null).map((w) => toDateKey(new Date(w.startedAt))))
}

export function currentStreak(keys: Set<string>, today: string): number {
  let date = dateFromKey(today)
  if (!keys.has(today)) date = shiftDays(date, -1)
  let count = 0
  while (keys.has(toDateKey(date))) {
    count += 1
    date = shiftDays(date, -1)
  }
  return count
}

export function longestStreak(keys: Set<string>): number {
  let longest = 0
  let count = 0
  let previous = ''
  for (const key of [...keys].sort()) {
    count = previous && toDateKey(shiftDays(dateFromKey(previous), 1)) === key ? count + 1 : 1
    longest = Math.max(longest, count)
    previous = key
  }
  return longest
}

export interface CalendarDay { date: string; day: number; active: boolean; today: boolean; future: boolean }

export function calendarWeeks(keys: Set<string>, now: Date, weeks = 5): CalendarDay[][] {
  const start = shiftDays(startOfWeek(now), -(weeks - 1) * 7)
  const today = toDateKey(now)
  return Array.from({ length: weeks }, (_, week) => Array.from({ length: 7 }, (_, day) => {
    const date = shiftDays(start, week * 7 + day)
    const key = toDateKey(date)
    return { date: key, day: date.getDate(), active: keys.has(key), today: key === today, future: key > today }
  }))
}

export interface WeekValue { weekStart: string; label: string; value: number }

function weeklyValues(
  workouts: Workout[], now: Date, weeks: number, valueOf: (workout: Workout) => number,
): WeekValue[] {
  const current = startOfWeek(now)
  return Array.from({ length: weeks }, (_, index) => {
    const start = shiftDays(current, (index - weeks + 1) * 7)
    const end = shiftDays(start, 7)
    const value = workouts
      .filter((w) => w.endedAt !== null && w.startedAt >= start.getTime() && w.startedAt < end.getTime())
      .reduce((sum, w) => sum + valueOf(w), 0)
    return { weekStart: toDateKey(start), label: `${start.getMonth() + 1}/${start.getDate()}`, value }
  })
}

export function weeklyWorkoutCounts(workouts: Workout[], now: Date, weeks = 12): WeekValue[] {
  return weeklyValues(workouts, now, weeks, () => 1)
}

export function weeklyCardioKm(workouts: Workout[], sets: SetRecord[], now: Date, weeks = 12): WeekValue[] {
  return weeklyValues(workouts, now, weeks, (workout) => sets
    .filter((set) => set.workoutId === workout.id)
    .reduce((sum, set) => sum + (set.distanceKm ?? 0), 0))
    .map((week) => ({ ...week, value: Math.round(week.value * 100) / 100 }))
}

export type WeightRange = '1m' | '3m' | 'all'

export function weightSeries(logs: BodyLog[], range: WeightRange, today: string): BodyLog[] {
  const earliest = range === 'all' ? '' : toDateKey(shiftDays(dateFromKey(today), range === '1m' ? -29 : -89))
  return logs.filter((log) => log.date >= earliest && log.date <= today).sort((a, b) => a.date.localeCompare(b.date))
}

export function weightChange(series: BodyLog[]): number | null {
  if (series.length < 2) return null
  return Math.round((series[series.length - 1].weightKg - series[0].weightKg) * 10) / 10
}

export interface ExercisePoint { workoutId: string; at: number; value: number }

export function exerciseSeries(exercise: Exercise, workouts: Workout[], sets: SetRecord[]): ExercisePoint[] {
  return workouts.filter((workout) => workout.endedAt !== null).flatMap((workout) => {
    const matching = sets.filter((set) => set.workoutId === workout.id && set.exerciseId === exercise.id)
    if (matching.length === 0) return []
    let value: number
    if (exercise.type === 'distance') {
      value = Math.round(matching.reduce((sum, set) => sum + (set.distanceKm ?? 0), 0) * 100) / 100
    } else {
      value = Math.max(...matching.map((set) => exercise.type === 'reps' ? set.reps ?? 0 : set.durationSec ?? 0))
    }
    return [{ workoutId: workout.id, at: workout.startedAt, value }]
  }).sort((a, b) => a.at - b.at)
}

export function personalBest(series: ExercisePoint[]): ExercisePoint | null {
  return series.reduce<ExercisePoint | null>((best, point) => {
    if (!best || point.value > best.value || (point.value === best.value && point.at < best.at)) return point
    return best
  }, null)
}

export function formatMetric(type: ExerciseType, value: number): string {
  if (type === 'reps') return `${value}回`
  if (type === 'duration') return formatDuration(value)
  return `${Number(value.toFixed(2))} km`
}

export interface NewRecord { exercise: Exercise; value: number; previous: number }

export function newRecords(
  workoutId: string, exercises: Exercise[], workouts: Workout[], sets: SetRecord[],
): NewRecord[] {
  const workout = workouts.find((item) => item.id === workoutId && item.endedAt !== null)
  if (!workout) return []
  const ids = [...new Set(sets.filter((set) => set.workoutId === workoutId)
    .sort((a, b) => a.order - b.order).map((set) => set.exerciseId))]
  return ids.flatMap((id) => {
    const exercise = exercises.find((item) => item.id === id)
    if (!exercise) return []
    const series = exerciseSeries(exercise, workouts, sets)
    const current = series.find((point) => point.workoutId === workoutId)
    const previous = personalBest(series.filter((point) => point.at < workout.startedAt))
    return current && previous && current.value > previous.value
      ? [{ exercise, value: current.value, previous: previous.value }]
      : []
  })
}

export function partBalance(exercises: Exercise[], workouts: Workout[], sets: SetRecord[], now: Date, days = 28):
Array<{ key: BodyPartKey; label: string; sets: number }> {
  const start = shiftDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), 1 - days).getTime()
  const ids = new Set(workouts.filter((w) => w.endedAt !== null && w.startedAt >= start && w.startedAt <= now.getTime())
    .map((w) => w.id))
  return BODY_PARTS.map((part) => ({
    key: part.key,
    label: part.label,
    sets: sets.filter((set) => {
      if (!ids.has(set.workoutId)) return false
      const exercise = exercises.find((item) => item.id === set.exerciseId)
      const primary = exercise ? musclesOf(exercise)?.primary : undefined
      return primary?.some((muscle) => part.muscles.includes(muscle)) ?? false
    }).length,
  }))
}

export function exercisesWithRecords(exercises: Exercise[], workouts: Workout[], sets: SetRecord[]):
Array<{ exercise: Exercise; count: number }> {
  const ids = new Set(workouts.filter((w) => w.endedAt !== null).map((w) => w.id))
  return exercises.map((exercise) => ({
    exercise,
    count: new Set(sets.filter((set) => set.exerciseId === exercise.id && ids.has(set.workoutId))
      .map((set) => set.workoutId)).size,
  })).filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.exercise.name.localeCompare(b.exercise.name))
}
