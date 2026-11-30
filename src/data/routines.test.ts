import { beforeEach, expect, test } from 'vitest'
import { db } from '../db/db'
import { ensureSeeded } from '../db/seed'
import { resetDb } from '../test/resetDb'
import { applyPreset, deleteRoutine, getRoutine, getSchedule, listRoutines, saveRoutine, setScheduleDay } from './routines'
import { listExercises } from './exercises'

beforeEach(resetDb)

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
