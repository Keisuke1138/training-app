import { db } from '../db/db'
import { resetDb } from '../test/resetDb'
import { exportData, importData } from './backup'
import { saveBodyLog } from './body'
import { addExercise } from './exercises'
import { getSettings, setSetting } from './settings'
import { addSet, finishWorkout, startWorkout } from './workouts'

beforeEach(resetDb)

async function snapshot() {
  const byId = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id))
  return {
    exercises: byId(await db.exercises.toArray()),
    workouts: byId(await db.workouts.toArray()),
    sets: byId(await db.sets.toArray()),
    bodyLogs: await db.bodyLogs.orderBy('date').toArray(),
    settings: await getSettings(),
  }
}

async function fill() {
  const pushup = await addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
  const run = await addExercise({ name: 'ラン', category: 'cardio', type: 'distance' })
  const w = await startWorkout(1000)
  await addSet(w.id, pushup.id, { reps: 10, load: '赤' })
  await addSet(w.id, run.id, { distanceKm: 3, durationSec: 1200, speedKmh: 9 })
  await finishWorkout(w.id, 5000)
  const active = await startWorkout(9000)
  await addSet(active.id, pushup.id, { reps: 5 })
  await saveBodyLog('2026-11-30', 72.4)
  await setSetting('targetWeightKg', 68)
  await setSetting('restTimerSec', 90)
}

test('エクスポートはセットをワークアウトの中に入れ、種目名を添える', async () => {
  await fill()
  const file = await exportData(new Date('2026-11-30T10:00:00Z'))
  expect(file.version).toBe(2)
  expect(file.exportedAt).toBe('2026-11-30T10:00:00.000Z')
  expect(file.exercises).toHaveLength(2)
  const finished = file.workouts.find((w) => w.endedAt === 5000)!
  expect(finished.sets.map((s) => s.exerciseName)).toEqual(['腕立て伏せ', 'ラン'])
  expect(finished.sets[0]).not.toHaveProperty('workoutId')
  expect(file.bodyLogs).toEqual([{ date: '2026-11-30', weightKg: 72.4 }])
  expect(file.settings).toEqual({ targetWeightKg: 68, restTimerSec: 90 })
})

test('エクスポート→全消去→インポートで元と同じデータに戻る', async () => {
  await fill()
  const before = await snapshot()
  const text = JSON.stringify(await exportData())
  await resetDb()
  await importData(text)
  expect(await snapshot()).toEqual(before)
})

test('インポートは既存データを置き換える', async () => {
  await fill()
  const text = JSON.stringify(await exportData())
  await addExercise({ name: '余分な種目', category: 'other', type: 'reps' })
  await saveBodyLog('2026-12-01', 80)
  await setSetting('heightCm', 175)
  await importData(text)
  expect(await db.exercises.count()).toBe(2)
  expect(await db.bodyLogs.count()).toBe(1)
  expect(await getSettings()).toEqual({ targetWeightKg: 68, restTimerSec: 90 })
})

describe('不正なファイルではデータが変わらない', () => {
  const cases: Array<[string, (file: any) => unknown]> = [
    ['JSON ではない', () => 'これはJSONではない'],
    ['version が違う', (f) => ({ ...f, version: 3 })],
    ['exercises がない', (f) => ({ ...f, exercises: undefined })],
    ['種目のタイプが不正', (f) => ({ ...f, exercises: [{ ...f.exercises[0], type: 'weight' }] })],
    ['セットが存在しない種目を指す', (f) => ({
      ...f,
      workouts: [{ ...f.workouts[0], sets: [{ ...f.workouts[0].sets[0], exerciseId: 'nope' }] }],
    })],
    ['セットの値が不正', (f) => ({
      ...f,
      workouts: [{ ...f.workouts[0], sets: [{ ...f.workouts[0].sets[0], reps: 0 }] }],
    })],
    ['体重が範囲外', (f) => ({ ...f, bodyLogs: [{ date: '2026-11-30', weightKg: 5 }] })],
    ['設定値が不正', (f) => ({ ...f, settings: { heightCm: 10 } })],
    ['ID が重複', (f) => ({ ...f, exercises: [f.exercises[0], f.exercises[0]] })],
  ]

  test.each(cases)('%s', async (_name, mutate) => {
    await fill()
    const before = await snapshot()
    const file = JSON.parse(JSON.stringify(await exportData()))
    const mutated = mutate(file)
    const text = typeof mutated === 'string' ? mutated : JSON.stringify(mutated)
    await expect(importData(text)).rejects.toThrow()
    expect(await snapshot()).toEqual(before)
  })
})
