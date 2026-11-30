import {
  activeDateKeys, calendarWeeks, currentStreak, exerciseSeries, exercisesWithRecords, formatMetric,
  longestStreak, newRecords, partBalance, personalBest, weeklyCardioKm, weeklyWorkoutCounts,
  weightChange, weightSeries,
} from './stats'
import type { Exercise, SetRecord, Workout } from './types'

const now = new Date(2026, 10, 30, 12)
const at = (day: number, hour = 9) => new Date(2026, 10, day, hour).getTime()
const workout = (id: string, day: number, finished = true): Workout => ({
  id, startedAt: at(day), endedAt: finished ? at(day, 10) : null, note: '',
})
const exercise = (id: string, type: Exercise['type'], poseKey?: Exercise['poseKey']): Exercise => ({
  id, name: id, type, category: 'other', archived: false, poseKey,
})
const set = (
  id: string, workoutId: string, exerciseId: string, order: number, values: Partial<SetRecord> = {},
): SetRecord => ({
  id, workoutId, exerciseId, order, ...values,
})

test('終了済みと連続日数', () => {
  const keys = activeDateKeys([workout('a', 30), workout('b', 29), workout('c', 27), workout('d', 28, false)])
  expect([...keys].sort()).toEqual(['2026-11-27', '2026-11-29', '2026-11-30'])
  expect(currentStreak(keys, '2026-11-30')).toBe(2)
  expect(currentStreak(new Set(['2026-11-29', '2026-11-28']), '2026-11-30')).toBe(2)
  expect(currentStreak(new Set(['2026-11-28']), '2026-11-30')).toBe(0)
  expect(longestStreak(new Set(['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-30']))).toBe(3)
  expect(longestStreak(new Set())).toBe(0)
})

test('カレンダーと未来の日', () => {
  const weeks = calendarWeeks(new Set(['2026-11-30']), now)
  expect(weeks).toHaveLength(5)
  expect(weeks.every((week) => week.length === 7)).toBe(true)
  expect(weeks[4][0]).toEqual({ date: '2026-11-30', day: 30, active: true, today: true, future: false })
  expect(weeks[4][1].future).toBe(true)
  expect(weeks[3][6].future).toBe(false)
})

test('週ごとの回数と距離', () => {
  const workouts = [workout('old', 29), workout('new', 30), workout('open', 30, false)]
  const sets = [set('1', 'old', 'run', 1, { distanceKm: 1.2 }),
    set('2', 'new', 'run', 1, { distanceKm: 2.345 }), set('3', 'open', 'run', 1, { distanceKm: 9 })]
  const counts = weeklyWorkoutCounts(workouts, now)
  const distances = weeklyCardioKm(workouts, sets, now)
  expect(counts).toHaveLength(12)
  expect(distances).toHaveLength(12)
  expect(counts.slice(-2)).toEqual([
    { weekStart: '2026-11-23', label: '11/23', value: 1 },
    { weekStart: '2026-11-30', label: '11/30', value: 1 },
  ])
  expect(distances.slice(-2).map((week) => week.value)).toEqual([1.2, 2.35])
})

test('体重の期間と変化', () => {
  const logs = [
    { date: '2026-11-30', weightKg: 68.24 }, { date: '2026-11-01', weightKg: 70 },
    { date: '2026-10-31', weightKg: 71 }, { date: '2026-09-02', weightKg: 72 },
    { date: '2026-09-01', weightKg: 73 }, { date: '2026-12-01', weightKg: 74 },
  ]
  const month = weightSeries(logs, '1m', '2026-11-30')
  expect(month.map((log) => log.date)).toEqual(['2026-11-01', '2026-11-30'])
  expect(weightSeries(logs, '3m', '2026-11-30')[0].date).toBe('2026-09-02')
  expect(weightSeries(logs, 'all', '2026-11-30')).toHaveLength(5)
  expect(weightChange(month)).toBe(-1.8)
  expect(weightChange(month.slice(0, 1))).toBeNull()
})

test('種目別の値と自己ベスト', () => {
  const workouts = [workout('later', 30), workout('earlier', 29), workout('open', 30, false)]
  const sets = [set('1', 'later', 'reps', 1, { reps: 8 }), set('2', 'later', 'reps', 2, { reps: 12 }),
    set('3', 'earlier', 'reps', 1, { reps: 12 }), set('4', 'open', 'reps', 1, { reps: 99 }),
    set('5', 'later', 'time', 1, { durationSec: 90 }), set('6', 'later', 'time', 2, { durationSec: 60 }),
    set('7', 'later', 'run', 1, { distanceKm: 1.234 }), set('8', 'later', 'run', 2, { distanceKm: 2.111 })]
  const series = exerciseSeries(exercise('reps', 'reps'), workouts, sets)
  expect(series.map((point) => point.value)).toEqual([12, 12])
  expect(personalBest(series)?.workoutId).toBe('earlier')
  expect(personalBest([])).toBeNull()
  expect(exerciseSeries(exercise('time', 'duration'), workouts, sets)[0].value).toBe(90)
  expect(exerciseSeries(exercise('run', 'distance'), workouts, sets)[0].value).toBe(3.35)
  expect([formatMetric('reps', 12), formatMetric('duration', 90), formatMetric('distance', 3.25)])
    .toEqual(['12回', '1:30', '3.25 km'])
})

test('自己ベストの更新', () => {
  const exercises = [exercise('a', 'reps'), exercise('b', 'reps'), exercise('first', 'reps')]
  const workouts = [workout('old', 29), workout('new', 30), workout('open', 28, false)]
  const sets = [set('1', 'old', 'a', 1, { reps: 10 }), set('2', 'old', 'b', 2, { reps: 8 }),
    set('3', 'new', 'a', 2, { reps: 11 }), set('4', 'new', 'b', 1, { reps: 8 }),
    set('5', 'new', 'first', 3, { reps: 20 }), set('6', 'open', 'a', 1, { reps: 99 })]
  expect(newRecords('new', exercises, workouts, sets)).toEqual([{ exercise: exercises[0], value: 11, previous: 10 }])
  expect(newRecords('open', exercises, workouts, sets)).toEqual([])
  expect(exercisesWithRecords(exercises, workouts, sets).map((item) => [item.exercise.id, item.count]))
    .toEqual([['a', 2], ['b', 2], ['first', 1]])
})

test('部位と期間の集計', () => {
  const exercises = [exercise('push', 'reps', 'pushup'), exercise('none', 'reps')]
  const workouts = [workout('now', 30), workout('boundary', 3), workout('old', 2), workout('open', 30, false),
    workout('future', 31)]
  const sets = workouts.map((w) => set(w.id, w.id, 'push', 1, { reps: 10 }))
  sets.push(set('none', 'now', 'none', 2, { reps: 10 }))
  const balance = partBalance(exercises, workouts, sets, now)
  expect(balance).toHaveLength(8)
  expect(balance.map((part) => [part.key, part.sets])).toEqual([
    ['chest', 2], ['shoulders', 0], ['arms', 2], ['back', 0],
    ['core', 0], ['hips', 0], ['legs', 0], ['stamina', 0],
  ])
})
