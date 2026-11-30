import { resetDb } from '../test/resetDb'
import { getSettings, setSetting } from './settings'

beforeEach(resetDb)

test('未設定のときはレストタイマー60秒だけが入っている', async () => {
  expect(await getSettings()).toEqual({ restTimerSec: 60 })
})

test('保存した値が読め、undefined で未設定に戻る', async () => {
  await setSetting('targetWeightKg', 68)
  await setSetting('targetDate', '2027-03-31')
  await setSetting('weeklyWorkoutTarget', 3)
  await setSetting('restTimerSec', 90)
  expect(await getSettings()).toEqual({
    targetWeightKg: 68,
    targetDate: '2027-03-31',
    weeklyWorkoutTarget: 3,
    restTimerSec: 90,
  })
  await setSetting('targetWeightKg', undefined)
  await setSetting('restTimerSec', undefined)
  expect(await getSettings()).toEqual({ targetDate: '2027-03-31', weeklyWorkoutTarget: 3, restTimerSec: 60 })
})

test('不正な値は保存されない', async () => {
  await expect(setSetting('heightCm', 50)).rejects.toThrow()
  await expect(setSetting('targetWeightKg', 500)).rejects.toThrow()
  await expect(setSetting('weeklyWorkoutTarget', 0)).rejects.toThrow()
  await expect(setSetting('weeklyCardioKmTarget', -1)).rejects.toThrow()
  await expect(setSetting('targetDate', '来月')).rejects.toThrow()
  await expect(setSetting('restTimerSec', 0)).rejects.toThrow()
  expect(await getSettings()).toEqual({ restTimerSec: 60 })
})
