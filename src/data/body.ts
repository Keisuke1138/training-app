import { db } from '../db/db'
import type { BodyLog } from '../domain/types'
import { validateWeightKg } from '../domain/validation'

export const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

export async function saveBodyLog(date: string, weightKg: number): Promise<void> {
  if (!DATE_KEY.test(date)) throw new Error('日付の形式が正しくありません')
  const error = validateWeightKg(weightKg)
  if (error) throw new Error(error)
  await db.bodyLogs.put({ date, weightKg })
}

export async function listBodyLogs(): Promise<BodyLog[]> {
  return db.bodyLogs.orderBy('date').reverse().toArray()
}

export async function latestBodyLog(): Promise<BodyLog | undefined> {
  return db.bodyLogs.orderBy('date').last()
}

export async function deleteBodyLog(date: string): Promise<void> {
  await db.bodyLogs.delete(date)
}
