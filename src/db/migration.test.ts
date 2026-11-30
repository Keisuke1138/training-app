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


