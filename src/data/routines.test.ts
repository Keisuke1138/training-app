import { beforeEach, expect, test } from 'vitest'
import { db } from '../db/db'
import { ensureSeeded } from '../db/seed'
import { resetDb } from '../test/resetDb'
import {
  applyPreset, deleteRoutine, getRoutine, getSchedule, listRoutines, saveRoutine, setRoutineItemTarget, setScheduleDay, startFocusWorkout,
} from './routines'
import { listExercises } from './exercises'

beforeEach(resetDb)

test('creates and updates a focus routine and starts a workout with its id', async () => {
  await expect(startFocusWorkout('chest')).rejects.toThrow('この部位の種目がありません')
  await ensureSeeded()
  const exercises = await listExercises()
  const workout = await startFocusWorkout('chest', 123)
  const routines = await listRoutines()
  expect(routines).toHaveLength(1)
  expect(routines[0]).toMatchObject({ name: '胸トレーニング', items: expect.arrayContaining([
    { exerciseId: exercises.find((item) => item.poseKey === 'pushup')!.id, sets: 3, reps: 10 },
    { exerciseId: exercises.find((item) => item.poseKey === 'bandChestPress')!.id, sets: 3, reps: 12 },
  ]) })
  expect(routines[0].items).toHaveLength(2)
  expect(workout).toMatchObject({ routineId: routines[0].id, startedAt: 123 })
  await db.routines.update(routines[0].id, { items: [] })
  await startFocusWorkout('chest', 456)
  expect((await listRoutines()).filter((item) => item.name === '胸トレーニング')).toHaveLength(1)
  expect((await getRoutine(routines[0].id))!.items).toHaveLength(2)
})

test('saves, validates and deletes routines and schedule', async () => {
  await ensureSeeded()
  const exercise = (await listExercises())[0]
  const item = { exerciseId: exercise.id, sets: 3, reps: 10 }
  const routine = await saveRoutine({ name: 'テスト', items: [item] })
  expect(await getRoutine(routine.id)).toEqual(routine)
  await expect(saveRoutine({ name: '', items: [item] })).rejects.toThrow()
  await expect(saveRoutine({ name: 'x', items: [{ ...item, sets: 0 }] })).rejects.toThrow()
  await expect(saveRoutine({ name: 'x', items: [{ ...item, reps: 0 }] })).rejects.toThrow()
  await expect(saveRoutine({ name: 'x', items: [{ ...item, exerciseId: 'missing' }] })).rejects.toThrow()
  await setScheduleDay(0, routine.id)
  expect(await getSchedule()).toHaveLength(1)
  await deleteRoutine(routine.id)
  expect(await getSchedule()).toEqual([])
})

test.each(['fullbody3', 'fullbody5', 'cardio4'])('applies preset %s', async (key) => {
  await ensureSeeded()
  await applyPreset(key)
  expect((await listRoutines()).length).toBeGreaterThan(0)
  expect((await getSchedule()).length).toBeGreaterThan(0)
})


test('preset contents, replacement, and missing or archived exercises', async () => {
  await ensureSeeded()
  await applyPreset('fullbody5')
  const routines = await listRoutines()
  expect(['全身A', '全身B', 'ラン20分'].map((name) => {
    const r = routines.find((item) => item.name === name)!
    return [r.name, r.items.map((i) => [i.sets, i.reps, i.distanceKm, i.durationSec])]
  })).toEqual([
    ['全身A', [[3, 10, undefined, undefined], [3, 15, undefined, undefined],
      [3, 12, undefined, undefined], [3, undefined, undefined, 30]]],
    ['全身B', [[3, 10, undefined, undefined], [3, 12, undefined, undefined],
      [3, 15, undefined, undefined], [3, 12, undefined, undefined]]],
    ['ラン20分', [[1, undefined, 3, 1200]]],
  ])
  expect((await getSchedule()).map((entry) => entry.weekday)).toEqual([0, 1, 2, 3, 4])
  await applyPreset('cardio4')
  expect((await getSchedule()).map((entry) => entry.weekday)).toEqual([0, 2, 4, 5])
  const run = (await listExercises()).find((e) => e.name === 'ルームランナー(ラン)')!
  await db.exercises.update(run.id, { archived: true })
  await applyPreset('cardio4')
  expect((await listRoutines()).find((r) => r.name === 'ラン30分')?.items).toEqual([])
  await applyPreset('fullbody3')
  expect((await getSchedule()).map((entry) => entry.weekday)).toEqual([0, 2, 4])
})

test('updates only the first matching target and ignores missing entries', async () => {
  await ensureSeeded()
  const exercise = (await listExercises()).find((item) => item.type === 'reps')!
  const item = { exerciseId: exercise.id, sets: 2, reps: 10 }
  const routine = await saveRoutine({ name: 'テスト', items: [item, item] })
  await setRoutineItemTarget(routine.id, exercise.id, 'reps', 12)
  expect((await getRoutine(routine.id))?.items).toEqual([{ ...item, reps: 12 }, item])
  await setRoutineItemTarget('missing', exercise.id, 'reps', 15)
  await setRoutineItemTarget(routine.id, 'missing', 'reps', 15)
  expect((await getRoutine(routine.id))?.items).toEqual([{ ...item, reps: 12 }, item])
})

test.each([0, -1, 1.5, NaN, Infinity])('rejects invalid target %s', async (value) => {
  await expect(setRoutineItemTarget('missing', 'missing', 'reps', value)).rejects.toThrow('目標値が正しくありません')
})
