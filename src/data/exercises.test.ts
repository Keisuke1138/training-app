import { ensureSeeded } from '../db/seed'
import { resetDb } from '../test/resetDb'
import { addExercise, listExercises, renameExercise, setExerciseArchived } from './exercises'

beforeEach(resetDb)

test('初期種目は17件で、2回呼んでも増えない', async () => {
  await ensureSeeded()
  await ensureSeeded()
  const all = await listExercises()
  expect(all).toHaveLength(17)
  expect(all.find((e) => e.name === 'プランク')).toMatchObject({ category: 'bodyweight', type: 'duration' })
  expect(all.find((e) => e.name === 'チューブロウ')).toMatchObject({ category: 'band', type: 'reps' })
  expect(all.find((e) => e.name === 'ルームランナー(ラン)')).toMatchObject({ category: 'cardio', type: 'distance' })
})

test('追加・名前変更ができ、名前は前後の空白を除く', async () => {
  const created = await addExercise({ name: ' 懸垂 ', category: 'bodyweight', type: 'reps' })
  expect(created).toMatchObject({ name: '懸垂', archived: false })
  await renameExercise(created.id, 'チンニング')
  expect((await listExercises())[0].name).toBe('チンニング')
})

test('空の名前は拒否する', async () => {
  await expect(addExercise({ name: '  ', category: 'other', type: 'reps' })).rejects.toThrow()
  const created = await addExercise({ name: '懸垂', category: 'bodyweight', type: 'reps' })
  await expect(renameExercise(created.id, '')).rejects.toThrow()
})

test('アーカイブした種目は既定で一覧に出ず、指定すれば出る。復元もできる', async () => {
  const created = await addExercise({ name: '懸垂', category: 'bodyweight', type: 'reps' })
  await setExerciseArchived(created.id, true)
  expect(await listExercises()).toHaveLength(0)
  expect(await listExercises({ includeArchived: true })).toHaveLength(1)
  await setExerciseArchived(created.id, false)
  expect(await listExercises()).toHaveLength(1)
})
