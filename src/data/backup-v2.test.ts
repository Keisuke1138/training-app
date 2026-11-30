import { beforeEach, expect, test } from 'vitest'
import { db } from '../db/db'
import { resetDb } from '../test/resetDb'
import { exportData, importData } from './backup'
import { addExercise } from './exercises'
import { saveRoutine, setScheduleDay } from './routines'
import { startWorkout } from './workouts'

beforeEach(resetDb)

test('round trips plans and workout references and rejects dangling references atomically', async () => {
  const exercise = await addExercise({ name: 'テスト', category: 'bodyweight', type: 'reps' })
  await db.exercises.update(exercise.id, { poseKey: 'pushup' })
  const routine = await saveRoutine({ name: 'テスト', items: [{ exerciseId: exercise.id, sets: 3, reps: 10 }] })
  await setScheduleDay(0, routine.id)
  await startWorkout(10, routine.id)
  const backup = await exportData()
  await resetDb()
  await importData(JSON.stringify(backup))
  expect(await exportData(new Date(backup.exportedAt))).toEqual(backup)
  for (const broken of [
    { ...backup, routines: [{ ...routine, items: [{ exerciseId: 'missing', sets: 1, reps: 1 }] }] },
    { ...backup, schedule: [{ weekday: 0, routineId: 'missing' }] },
    { ...backup, workouts: [{ ...backup.workouts[0], routineId: 'missing' }] },
  ]) {
    await expect(importData(JSON.stringify(broken))).rejects.toThrow()
    expect(await exportData(new Date(backup.exportedAt))).toEqual(backup)
  }
})

test('imports version 1 with empty plans', async () => {
  const backup = await exportData()
  await importData(JSON.stringify({ ...backup, version: 1, routines: undefined, schedule: undefined }))
  expect(await db.routines.count()).toBe(0)
  expect(await db.schedule.count()).toBe(0)
})
