import type { SetRecord, Workout } from './types'

const round = (n: number, digits: number) => {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

export function previousSets(
  exerciseId: string,
  currentWorkoutId: string | null,
  workouts: Workout[],
  sets: SetRecord[],
): SetRecord[] {
  const candidates = workouts
    .filter((w) => w.id !== currentWorkoutId && w.endedAt !== null)
    .sort((a, b) => b.startedAt - a.startedAt)
  for (const w of candidates) {
    const found = sets
      .filter((s) => s.workoutId === w.id && s.exerciseId === exerciseId)
      .sort((a, b) => a.order - b.order)
    if (found.length > 0) return found
  }
  return []
}

export function workoutDurationSec(w: Workout): number | null {
  return w.endedAt === null ? null : Math.round((w.endedAt - w.startedAt) / 1000)
}

export function startOfWeek(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

export function weeklyProgress(
  workouts: Workout[],
  sets: SetRecord[],
  now: Date,
): { workoutCount: number; cardioKm: number } {
  const start = startOfWeek(now)
  const end = new Date(start)
  end.setDate(end.getDate() + 7)
  const ids = new Set(
    workouts
      .filter((w) => w.endedAt !== null && w.startedAt >= start.getTime() && w.startedAt < end.getTime())
      .map((w) => w.id),
  )
  const cardioKm = sets
    .filter((s) => ids.has(s.workoutId))
    .reduce((sum, s) => sum + (s.distanceKm ?? 0), 0)
  return { workoutCount: ids.size, cardioKm: round(cardioKm, 2) }
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100
  return round(weightKg / (m * m), 1)
}

export function weightToGo(currentKg: number, targetKg: number): number {
  return round(currentKg - targetKg, 1)
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function daysUntil(targetDate: string, today: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUtc(targetDate) - toUtc(today)) / 86_400_000)
}
