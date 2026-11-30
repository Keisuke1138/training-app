import {
  bmi,
  daysUntil,
  previousSets,
  startOfWeek,
  toDateKey,
  weeklyProgress,
  weightToGo,
  workoutDurationSec,
} from './calc'
import type { SetRecord, Workout } from './types'

const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).getTime()
const workout = (id: string, startedAt: number, ended = true): Workout => ({
  id,
  startedAt,
  endedAt: ended ? startedAt + 30 * 60 * 1000 : null,
  note: '',
})
const set = (id: string, workoutId: string, exerciseId: string, order: number, extra: Partial<SetRecord> = {}): SetRecord => ({
  id,
  workoutId,
  exerciseId,
  order,
  ...extra,
})

describe('previousSets', () => {
  const workouts = [
    workout('old', at(2026, 11, 20)),
    workout('recent', at(2026, 11, 25)),
    workout('other', at(2026, 11, 27)),
    workout('current', at(2026, 11, 30), false),
  ]
  const sets = [
    set('a', 'old', 'pushup', 1, { reps: 8 }),
    set('c', 'recent', 'pushup', 2, { reps: 11 }),
    set('b', 'recent', 'pushup', 1, { reps: 12 }),
    set('d', 'other', 'squat', 1, { reps: 20 }),
    set('e', 'current', 'pushup', 1, { reps: 13 }),
  ]

  test('その種目を含む直近の終了済みワークアウトのセットを順番どおり返す', () => {
    expect(previousSets('pushup', 'current', workouts, sets).map((s) => s.id)).toEqual(['b', 'c'])
  })

  test('現在のワークアウトと記録中のワークアウトは対象外', () => {
    expect(previousSets('pushup', null, workouts, sets).map((s) => s.id)).toEqual(['b', 'c'])
  })

  test('記録がなければ空配列', () => {
    expect(previousSets('plank', 'current', workouts, sets)).toEqual([])
  })
})

test('workoutDurationSec', () => {
  expect(workoutDurationSec({ id: 'w', startedAt: 1000, endedAt: 61000, note: '' })).toBe(60)
  expect(workoutDurationSec({ id: 'w', startedAt: 1000, endedAt: null, note: '' })).toBeNull()
})

describe('startOfWeek', () => {
  test('水曜なら同じ週の月曜0時', () => {
    expect(startOfWeek(new Date(2026, 11, 2, 12)).getTime()).toBe(at(2026, 11, 30))
  })
  test('日曜なら6日前の月曜0時', () => {
    expect(startOfWeek(new Date(2026, 11, 6, 23)).getTime()).toBe(at(2026, 11, 30))
  })
  test('月曜0時ちょうどはその日', () => {
    expect(startOfWeek(new Date(2026, 10, 30, 0)).getTime()).toBe(at(2026, 11, 30))
  })
})

test('weeklyProgress: 月曜始まりで終了済みだけを数える', () => {
  const workouts = [
    workout('lastWeek', at(2026, 11, 29, 23)),
    workout('monday', at(2026, 11, 30, 0)),
    workout('active', at(2026, 12, 1), false),
    workout('wednesday', at(2026, 12, 2, 8)),
    workout('nextWeek', at(2026, 12, 7, 0)),
  ]
  const sets = [
    set('1', 'lastWeek', 'run', 1, { distanceKm: 5, durationSec: 1800 }),
    set('2', 'monday', 'run', 1, { distanceKm: 2.5, durationSec: 900 }),
    set('3', 'active', 'run', 1, { distanceKm: 9, durationSec: 3600 }),
    set('4', 'wednesday', 'run', 1, { distanceKm: 1.7, durationSec: 600 }),
    set('5', 'wednesday', 'pushup', 2, { reps: 10 }),
    set('6', 'nextWeek', 'run', 1, { distanceKm: 3, durationSec: 1200 }),
  ]
  const result = weeklyProgress(workouts, sets, new Date(2026, 11, 2, 12))
  expect(result.workoutCount).toBe(2)
  expect(result.cardioKm).toBeCloseTo(4.2, 5)
})

test('bmi は小数1桁', () => {
  expect(bmi(70, 175)).toBe(22.9)
})

test('weightToGo は現在−目標を小数1桁で返す', () => {
  expect(weightToGo(72.4, 70)).toBe(2.4)
  expect(weightToGo(70, 70)).toBe(0)
  expect(weightToGo(58, 60)).toBe(-2)
})

test('toDateKey は端末ローカルの YYYY-MM-DD', () => {
  expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
})

test('daysUntil', () => {
  expect(daysUntil('2026-12-31', '2026-11-30')).toBe(31)
  expect(daysUntil('2026-11-30', '2026-11-30')).toBe(0)
  expect(daysUntil('2026-11-29', '2026-11-30')).toBe(-1)
})
