import { describe, expect, it } from 'vitest'
import { formatTarget, initialSetValues, todayPlan, weekdayIndex, weeklyPlanProgress } from './plan'
import type { Routine, ScheduleEntry, SetRecord, Workout } from './types'

const routine: Routine = { id: 'r', name: '全身', items: [] }
const schedule: ScheduleEntry[] = [{ weekday: 0, routineId: 'r' }]
const monday = new Date(2026, 10, 30, 12)
const workout: Workout = { id: 'w', startedAt: monday.getTime(), endedAt: monday.getTime(), note: '', routineId: 'r' }

describe('plan', () => {
  it('distinguishes no schedule, rest, planned and completed days', () => {
    expect(weekdayIndex(monday)).toBe(0)
    expect(todayPlan([], [routine], [], monday).status).toBe('none')
    expect(todayPlan(schedule, [routine], [], new Date(2026, 11, 1)).status).toBe('rest')
    expect(todayPlan(schedule, [routine], [], monday).status).toBe('todo')
    expect(todayPlan(schedule, [routine], [workout], monday).status).toBe('done')
  })

  it('counts matching finished workouts once per scheduled day in a Monday week', () => {
    const active = { ...workout, id: 'active', endedAt: null }
    const other = { ...workout, id: 'other', routineId: 'other' }
    expect(weeklyPlanProgress(schedule, [active, other], monday)).toEqual({ planned: 1, done: 0 })
    expect(weeklyPlanProgress(schedule, [active, other, workout, workout], monday)).toEqual({ planned: 1, done: 1 })
  })

  it('uses previous, then last, then target values', () => {
    const previous = { reps: 8 } as SetRecord
    const last = { reps: 7 } as SetRecord
    const target = { exerciseId: 'e', sets: 3, reps: 10 }
    expect(initialSetValues(previous, last, target).reps).toBe(8)
    expect(initialSetValues(undefined, last, target).reps).toBe(7)
    expect(initialSetValues(undefined, undefined, target).reps).toBe(10)
  })
})


test('formats each target type', () => {
  expect(formatTarget('reps', { exerciseId: 'e', sets: 3, reps: 10 })).toBe('3セット × 10回')
  expect(formatTarget('duration', { exerciseId: 'e', sets: 3, durationSec: 30 })).toBe('3セット × 30秒')
  expect(formatTarget('distance', { exerciseId: 'e', sets: 1, distanceKm: 3, durationSec: 1200 }))
    .toBe('1セット × 3 km / 20:00')
})
