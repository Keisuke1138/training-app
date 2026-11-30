import { beforeEach, expect, test } from 'vitest'
import { ensureSeeded } from '../db/seed'
import { resetDb } from '../test/resetDb'
import { exportData, importData } from './backup'
import { applyPreset, listRoutines, saveRoutine } from './routines'

beforeEach(resetDb)

test('routine creation order survives editing and backup', async () => {
  await ensureSeeded()
  await applyPreset('fullbody3')
  const original = await listRoutines()
  expect(original.map((routine) => routine.name)).toEqual(['全身A', '全身B'])
  await saveRoutine({ ...original[0], name: 'edited' })
  await saveRoutine({ name: 'added', items: [] })
  const expected = ['edited', '全身B', 'added']
  expect((await listRoutines()).map((routine) => routine.name)).toEqual(expected)
  await importData(JSON.stringify(await exportData()))
  expect((await listRoutines()).map((routine) => routine.name)).toEqual(expected)
})
