import { db } from '../db/db'
import type { Settings } from '../domain/types'
import { validateHeightCm, validatePositive, validateWeightKg } from '../domain/validation'
import { DATE_KEY } from './body'

export const DEFAULT_REST_TIMER_SEC = 60

const validators: { [K in keyof Settings]-?: (value: NonNullable<Settings[K]>) => string | null } = {
  heightCm: validateHeightCm,
  targetWeightKg: validateWeightKg,
  targetDate: (v) => (DATE_KEY.test(v) ? null : '日付の形式が正しくありません'),
  weeklyWorkoutTarget: validatePositive,
  weeklyCardioKmTarget: validatePositive,
  restTimerSec: validatePositive,
  guideTempo: (v) => ['slow', 'normal', 'fast'].includes(v) ? null : 'テンポが不正です',
  guideVoice: (v) => typeof v === 'boolean' ? null : '声の設定が不正です',
}

export const SETTING_KEYS = Object.keys(validators) as Array<keyof Settings>

export function validateSetting<K extends keyof Settings>(key: K, value: NonNullable<Settings[K]>): string | null {
  return (validators[key] as (value: NonNullable<Settings[K]>) => string | null)(value)
}

export async function getSettings(): Promise<Settings> {
  const rows = await db.settings.toArray()
  const settings: Settings = { restTimerSec: DEFAULT_REST_TIMER_SEC }
  for (const row of rows) {
    if ((SETTING_KEYS as string[]).includes(row.key)) {
      ;(settings as unknown as Record<string, unknown>)[row.key] = row.value
    }
  }
  return settings
}

export async function setSetting<K extends keyof Settings>(key: K, value: Settings[K] | undefined): Promise<void> {
  if (value === undefined) {
    await db.settings.delete(key)
    return
  }
  const error = validateSetting(key, value as NonNullable<Settings[K]>)
  if (error) throw new Error(error)
  await db.settings.put({ key, value })
}
