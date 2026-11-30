import { resetDb } from '../test/resetDb'
import { addExercise, setExerciseArchived } from './exercises'
import {
  addSet,
  deleteSet,
  deleteWorkout,
  finishWorkout,
  getActiveWorkout,
  getPreviousSets,
  getWorkout,
  listAllSets,
  listFinishedWorkouts,
  listSets,
  startWorkout,
  updateSet,
  updateWorkoutNote,
} from './workouts'

beforeEach(resetDb)

const pushup = () => addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
const run = () => addExercise({ name: 'ラン', category: 'cardio', type: 'distance' })

test('開始すると記録中になり、もう一度開始しても同じものが返る', async () => {
  const first = await startWorkout(1000)
  const second = await startWorkout(2000)
  expect(second.id).toBe(first.id)
  expect((await getActiveWorkout())?.id).toBe(first.id)
  expect(await listFinishedWorkouts()).toHaveLength(0)
})

test('セットを追加すると順番が振られ、タイプに合う値だけ保存される', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  const a = await addSet(w.id, ex.id, { reps: 10, load: '赤', distanceKm: 5 })
  const b = await addSet(w.id, ex.id, { reps: 8 })
  expect(a.order).toBe(1)
  expect(b.order).toBe(2)
  expect(a).not.toHaveProperty('distanceKm')
  expect((await listSets(w.id)).map((s) => s.reps)).toEqual([10, 8])
})

test('不正な値のセットは保存されない', async () => {
  const ex = await run()
  const w = await startWorkout(1000)
  await expect(addSet(w.id, ex.id, { distanceKm: 3 })).rejects.toThrow()
  const ok = await addSet(w.id, ex.id, { distanceKm: 3, durationSec: 1200 })
  await expect(updateSet(ok.id, { distanceKm: 0, durationSec: 1200 })).rejects.toThrow()
  expect(await listSets(w.id)).toHaveLength(1)
  expect((await listSets(w.id))[0].distanceKm).toBe(3)
})

test('セットの更新と削除', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  const s = await addSet(w.id, ex.id, { reps: 10 })
  await updateSet(s.id, { reps: 12 })
  expect((await listSets(w.id))[0].reps).toBe(12)
  await deleteSet(s.id)
  expect(await listSets(w.id)).toHaveLength(0)
})

test('終了すると履歴に入り、記録中ではなくなる', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  await addSet(w.id, ex.id, { reps: 10 })
  expect(await finishWorkout(w.id, 61000)).toBe(true)
  expect(await getActiveWorkout()).toBeUndefined()
  expect(await listFinishedWorkouts()).toMatchObject([{ id: w.id, endedAt: 61000 }])
})

test('セット0件で終了するとワークアウトは破棄される', async () => {
  const w = await startWorkout(1000)
  expect(await finishWorkout(w.id, 2000)).toBe(false)
  expect(await getWorkout(w.id)).toBeUndefined()
  expect(await listFinishedWorkouts()).toHaveLength(0)
})

test('履歴は新しい順', async () => {
  const ex = await pushup()
  for (const start of [1000, 3000, 2000]) {
    const w = await startWorkout(start)
    await addSet(w.id, ex.id, { reps: 10 })
    await finishWorkout(w.id, start + 500)
  }
  expect((await listFinishedWorkouts()).map((w) => w.startedAt)).toEqual([3000, 2000, 1000])
})

test('メモの更新と、セットごとのワークアウト削除', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  await addSet(w.id, ex.id, { reps: 10 })
  await finishWorkout(w.id, 2000)
  await updateWorkoutNote(w.id, '調子よい')
  expect((await getWorkout(w.id))?.note).toBe('調子よい')
  await deleteWorkout(w.id)
  expect(await getWorkout(w.id)).toBeUndefined()
  expect(await listAllSets()).toHaveLength(0)
})

test('前回記録は直近の終了済みワークアウトから取れる', async () => {
  const ex = await pushup()
  const first = await startWorkout(1000)
  await addSet(first.id, ex.id, { reps: 10 })
  await addSet(first.id, ex.id, { reps: 8 })
  await finishWorkout(first.id, 2000)
  const current = await startWorkout(5000)
  await addSet(current.id, ex.id, { reps: 11 })
  expect((await getPreviousSets(ex.id, current.id)).map((s) => s.reps)).toEqual([10, 8])
})

test('種目をアーカイブしても過去の記録は読める', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  await addSet(w.id, ex.id, { reps: 10 })
  await finishWorkout(w.id, 2000)
  await setExerciseArchived(ex.id, true)
  expect(await listSets(w.id)).toMatchObject([{ exerciseId: ex.id, reps: 10 }])
})
