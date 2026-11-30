import { resetDb } from '../test/resetDb'
import { deleteBodyLog, latestBodyLog, listBodyLogs, saveBodyLog } from './body'

beforeEach(resetDb)

test('同じ日の体重は上書きされる', async () => {
  await saveBodyLog('2026-11-30', 72.4)
  await saveBodyLog('2026-11-30', 72.1)
  expect(await listBodyLogs()).toEqual([{ date: '2026-11-30', weightKg: 72.1 }])
})

test('新しい順に並び、最新が取れ、削除できる', async () => {
  await saveBodyLog('2026-11-28', 73)
  await saveBodyLog('2026-11-30', 72)
  await saveBodyLog('2026-11-29', 72.5)
  expect((await listBodyLogs()).map((l) => l.date)).toEqual(['2026-11-30', '2026-11-29', '2026-11-28'])
  expect(await latestBodyLog()).toEqual({ date: '2026-11-30', weightKg: 72 })
  await deleteBodyLog('2026-11-30')
  expect((await latestBodyLog())?.date).toBe('2026-11-29')
})

test('範囲外の体重と不正な日付は保存されない', async () => {
  await expect(saveBodyLog('2026-11-30', 10)).rejects.toThrow()
  await expect(saveBodyLog('2026/11/30', 70)).rejects.toThrow()
  expect(await listBodyLogs()).toHaveLength(0)
  expect(await latestBodyLog()).toBeUndefined()
})
