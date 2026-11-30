import { expect, test } from 'vitest'
import { BODY_PARTS, buildFocusRoutineItems, exercisesForPart, formatMuscles, musclesOf, POSE_MUSCLES } from './muscles'
import { POSE_KEY_BY_SEED_NAME } from './presets'
import type { Exercise, PoseKey } from './types'

const exercise = (id: string, poseKey?: PoseKey, type: Exercise['type'] = 'reps'): Exercise => ({
  id, name: id, category: 'bodyweight', type, archived: false, poseKey,
})

test('defines muscles for every seed pose and handles exercises without a pose', () => {
  expect(Object.keys(POSE_MUSCLES).sort()).toEqual(Object.values(POSE_KEY_BY_SEED_NAME).sort())
  expect(musclesOf(exercise('unknown'))).toBeUndefined()
  expect(BODY_PARTS).toHaveLength(8)
})

test('orders primary before secondary and excludes archived and unknown exercises', () => {
  const rows = [exercise('secondary', 'plank'), exercise('primary', 'bandShoulderPress'),
    { ...exercise('archived', 'bandShoulderPress'), archived: true }, exercise('unknown')]
  expect(exercisesForPart('shoulders', rows).map(({ exercise: e, role }) => [e.id, role]))
    .toEqual([['primary', 'primary'], ['secondary', 'secondary']])
})

test('formats all muscle combinations', () => {
  expect(formatMuscles(POSE_MUSCLES.pushup)).toBe('効く部位：胸・二の腕（補助：肩・お腹）')
  expect(formatMuscles(POSE_MUSCLES.crunch)).toBe('効く部位：お腹')
  expect(formatMuscles(POSE_MUSCLES.stretch)).toBe('補助：太もも裏・腰')
  expect(formatMuscles({ primary: [], secondary: [] })).toBe('')
})

test('builds up to four ordered items with type and pose defaults', () => {
  const rows = [exercise('run', 'run', 'distance'), exercise('squat', 'squat'), exercise('lunge', 'lunge'),
    exercise('calf', 'calfRaise'), exercise('other', 'bandSquat')]
  expect(buildFocusRoutineItems('legs', rows)).toEqual([
    { exerciseId: 'squat', sets: 3, reps: 12 }, { exerciseId: 'lunge', sets: 3, reps: 10 },
    { exerciseId: 'calf', sets: 3, reps: 12 }, { exerciseId: 'other', sets: 3, reps: 12 },
  ])
  expect(buildFocusRoutineItems('shoulders', [exercise('plank', 'plank', 'duration')]))
    .toEqual([{ exerciseId: 'plank', sets: 3, durationSec: 30 }])
  expect(buildFocusRoutineItems('stamina', [rows[0]])).toEqual([
    { exerciseId: 'run', sets: 1, distanceKm: 3, durationSec: 1200 },
  ])
  expect(buildFocusRoutineItems('chest', [exercise('push', 'pushup')])[0].reps).toBe(10)
})
