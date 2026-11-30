import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { AppDB } from './db'

it('upgrades version 1 without losing existing rows', async () => {
  const name = `migration-${crypto.randomUUID()}`
  const old = new Dexie(name)
  old.version(1).stores({
    exercises: 'id', workouts: 'id, startedAt', sets: 'id, workoutId, exerciseId', bodyLogs: 'date', settings: 'key',
  })
  await old.table('exercises').add({ id: 'e', name: '腕立て伏せ', category: 'bodyweight', type: 'reps', archived: false })
  await old.table('workouts').add({ id: 'w', startedAt: 1, endedAt: 2, note: '' })
  old.close()
  const upgraded = new AppDB(name)
  expect((await upgraded.exercises.get('e'))?.poseKey).toBe('pushup')
  expect((await upgraded.workouts.get('w'))?.startedAt).toBe(1)
  await upgraded.delete()
})

it('upgrades version 2 while preserving rows and adding only missing exercises', async () => {
  const name = `migration-${crypto.randomUUID()}`
  const old = new Dexie(name)
  old.version(1).stores({
    exercises: 'id', workouts: 'id, startedAt', sets: 'id, workoutId, exerciseId', bodyLogs: 'date', settings: 'key',
  })
  old.version(2).stores({ routines: 'id', schedule: 'weekday' })
  const existing = { id: 'e', name: 'ヒップリフト', category: 'other', type: 'reps', archived: true }
  await old.table('exercises').add(existing)
  await old.table('workouts').add({ id: 'w', startedAt: 1, endedAt: 2, note: 'kept' })
  await old.table('routines').add({ id: 'r', name: 'kept', items: [] })
  await old.table('schedule').add({ weekday: 0, routineId: 'r' })
  old.close()
  const upgraded = new AppDB(name)
  expect(await upgraded.exercises.get('e')).toEqual(existing)
  expect(await upgraded.workouts.get('w')).toMatchObject({ note: 'kept' })
  expect(await upgraded.routines.get('r')).toMatchObject({ name: 'kept' })
  expect(await upgraded.schedule.get(0)).toEqual({ weekday: 0, routineId: 'r' })
  const exercises = await upgraded.exercises.toArray()
  expect(exercises.filter((item) => item.name === 'ヒップリフト')).toHaveLength(1)
  expect(exercises.find((item) => item.name === 'カーフレイズ')).toMatchObject({ poseKey: 'calfRaise' })
  expect(exercises.find((item) => item.name === 'チューブトライセプス')).toMatchObject({ poseKey: 'bandTriceps' })
  await upgraded.delete()
})


