import { buildAdvice, buildConsultText } from './coach'
import type { CoachInput } from './coach'
import type { Exercise, SetRecord, Workout } from './types'

const now = new Date(2026, 11, 3, 12)
const workout = (id: string, day: number, ended = true): Workout => ({
  id, startedAt: new Date(2026, 11, day, 9).getTime(), endedAt: ended ? now.getTime() : null, note: '', routineId: 'r',
})
const exercise: Exercise = {
  id: 'e', name: '腕立て', category: 'bodyweight', type: 'reps', archived: false, poseKey: 'pushup',
}
const set = (workoutId: string, reps = 10, order = 0): SetRecord => ({
  id: `${workoutId}-${order}`, workoutId, exerciseId: 'e', order, reps,
})
const input = (overrides: Partial<CoachInput> = {}): CoachInput => ({
  now, exercises: [exercise], workouts: [], sets: [], bodyLogs: [], settings: { restTimerSec: 60 },
  routines: [], schedule: [], ...overrides,
})
const ids = (value: CoachInput) => buildAdvice(value).map((a) => a.id)

test('開始と間隔、未終了を無視する', () => {
  expect(ids(input({ workouts: [workout('open', 3, false)] }))).toEqual(['start'])
  expect(ids(input({ workouts: [workout('a', 1)] }))).not.toContain('gap')
  expect(ids(input({ workouts: [workout('a', 0)] }))).toContain('gap')
})

test('体重の期限は週1kgを超えた場合のみ', () => {
  const base = input({ settings: { restTimerSec: 60, targetWeightKg: 70, targetDate: '2026-12-10' },
    bodyLogs: [{ date: '2026-12-03', weightKg: 71 }] })
  expect(ids(base)).not.toContain('weight-pace')
  base.bodyLogs[0].weightKg = 71.1
  expect(buildAdvice(base).find((a) => a.id === 'weight-pace')?.body).toContain('週 1.1 kg')
})

test('逆方向の体重変化は7日と0.5kgが境界', () => {
  const base = input({ settings: { restTimerSec: 60, targetWeightKg: 60 }, bodyLogs: [
    { date: '2026-11-26', weightKg: 70 }, { date: '2026-12-03', weightKg: 70.5 },
  ] })
  expect(ids(base)).toContain('weight-away')
  base.bodyLogs[0].date = '2026-11-27'
  expect(ids(base)).not.toContain('weight-away')
  base.bodyLogs[0].date = '2026-11-26'
  base.bodyLogs[1].weightKg = 70.4
  expect(ids(base)).not.toContain('weight-away')
})

test('目標の上げ下げは2回とセット数を判定する', () => {
  const base = input({ workouts: [workout('a', 2), workout('b', 3)],
    sets: [set('a'), set('a', 10, 1), set('b'), set('b', 10, 1)],
    routines: [{ id: 'r', name: 'メニュー', items: [{ exerciseId: 'e', sets: 2, reps: 10 }] }] })
  expect(buildAdvice(base).find((a) => a.id.startsWith('raise'))?.adjust?.label).toBe('目標を12回にする')
  expect(ids({ ...base, workouts: [base.workouts[0]] })).not.toContain('raise:r:e')
  base.sets.pop()
  expect(ids(base)).not.toContain('raise:r:e')
  base.sets = [set('a', 8), set('b', 9)]
  expect(buildAdvice(base).find((a) => a.id.startsWith('lower'))?.adjust?.value).toBe(9)
  base.sets[0].reps = 10
  expect(ids(base)).not.toContain('lower:r:e')
  base.exercises = [{ ...exercise, archived: true }]
  expect(ids(base)).not.toContain('raise:r:e')
})

test('部位バランスは20セットから、有酸素は木曜から', () => {
  const base = input({ workouts: [workout('a', 3)], sets: Array.from({ length: 19 }, (_, i) => set('a', 10, i)),
    exercises: [{ ...exercise, poseKey: 'bandChestPress' }], settings: { restTimerSec: 60, weeklyCardioKmTarget: 4 } })
  expect(ids(base)).not.toContain('balance')
  base.sets.push(set('a', 10, 19))
  expect(ids(base)).toContain('balance')
  expect(ids(base)).toContain('cardio-week')
  base.now = new Date(2026, 11, 2, 12)
  base.workouts = [workout('a', 2)]
  expect(ids(base)).not.toContain('cardio-week')
})

test('有酸素なし、体重記録、週間目標と連続日数', () => {
  const base = input({ workouts: [workout('a', 3), workout('b', 2), workout('c', 1), workout('d', 0)],
    settings: { restTimerSec: 60, targetWeightKg: 60, weeklyWorkoutTarget: 4 } })
  expect(ids(base)).toEqual(expect.arrayContaining(['cardio-none', 'weight-log', 'week-goal', 'streak']))
  base.sets = [{ ...set('a'), distanceKm: 1 }]
  expect(ids(base)).not.toContain('cardio-none')
  base.workouts = base.workouts.slice(0, 2)
  expect(ids(base)).not.toContain('streak')
  base.bodyLogs = [{ date: '2026-11-27', weightKg: 70 }]
  expect(ids(base)).not.toContain('weight-log')
})

test('自己ベストは直近の終了済み記録で更新したとき', () => {
  const base = input({ workouts: [workout('a', 1), workout('b', 3)], sets: [set('a', 8), set('b', 10)] })
  expect(ids(base)).toContain('record')
  base.sets[1].reps = 8
  expect(ids(base)).not.toContain('record')
})

test('体重到達予測は52週まで', () => {
  const base = input({ settings: { restTimerSec: 60, targetWeightKg: 59.6 }, bodyLogs: [
    { date: '2026-11-26', weightKg: 70.2 }, { date: '2026-12-03', weightKg: 70 },
  ] })
  expect(ids(base)).toContain('weight-eta')
  base.settings.targetWeightKg = 59.3
  expect(ids(base)).not.toContain('weight-eta')
})

test('助言は規則の順で、相談文は節と休みを表示する', () => {
  const base = input({ workouts: [workout('a', 0)], settings: { restTimerSec: 60, targetWeightKg: 60 },
    schedule: [{ weekday: 0, routineId: 'r' }],
    routines: [{ id: 'r', name: 'メニュー', items: [{ exerciseId: 'e', sets: 2, reps: 10 }] }] })
  expect(ids(base).slice(0, 2)).toEqual(['gap', 'weight-log'])
  const text = buildConsultText(base)
  expect(text).toContain('【いまのプラン】\n- 月:メニュー')
  expect(text).toContain('- 火:休み')
  expect(text).toContain('【アプリからの助言】\n- 3日あいています:')
  const empty = buildConsultText(input({ exercises: [] }))
  expect(empty).toContain('【直近2週間の記録】\n- 記録なし')
  expect(empty).not.toContain('【いまのプラン】')
  expect(empty).toContain('【わたしについて】\n- 器具:自重、ゴムチューブ、ルームランナー')
})
