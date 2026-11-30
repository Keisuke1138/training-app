import { db } from '../db/db'
import type { BodyLog, Exercise, SetRecord, Settings, Workout } from '../domain/types'
import { validateSetValues, validateWeightKg } from '../domain/validation'
import { DATE_KEY } from './body'
import { getSettings, SETTING_KEYS, validateSetting } from './settings'

export interface BackupFile {
  version: 1
  exportedAt: string
  exercises: Exercise[]
  workouts: Array<Workout & { sets: Array<Omit<SetRecord, 'workoutId'> & { exerciseName: string }> }>
  bodyLogs: BodyLog[]
  settings: Partial<Settings>
}

interface ParsedBackup {
  exercises: Exercise[]
  workouts: Workout[]
  sets: SetRecord[]
  bodyLogs: BodyLog[]
  settings: Array<{ key: string; value: unknown }>
}

export async function exportData(now: Date = new Date()): Promise<BackupFile> {
  const [exercises, workouts, sets, bodyLogs, allSettings, settingRows] = await Promise.all([
    db.exercises.toArray(),
    db.workouts.orderBy('startedAt').toArray(),
    db.sets.toArray(),
    db.bodyLogs.orderBy('date').toArray(),
    getSettings(),
    db.settings.toArray(),
  ])
  const names = new Map(exercises.map((e) => [e.id, e.name]))
  const storedKeys = new Set(settingRows.map((r) => r.key))
  const settings: Record<string, unknown> = {}
  for (const key of SETTING_KEYS) {
    if (storedKeys.has(key)) settings[key] = allSettings[key]
  }
  return {
    version: 1,
    exportedAt: now.toISOString(),
    exercises,
    workouts: workouts.map((w) => ({
      ...w,
      sets: sets
        .filter((s) => s.workoutId === w.id)
        .sort((a, b) => a.order - b.order)
        .map(({ workoutId: _workoutId, ...rest }) => ({ ...rest, exerciseName: names.get(rest.exerciseId) ?? '' })),
    })),
    bodyLogs,
    settings: settings as Partial<Settings>,
  }
}

const fail = (message: string): never => {
  throw new Error(`インポートできません:${message}`)
}
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string' && v.length > 0
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const CATEGORIES = ['bodyweight', 'band', 'cardio', 'other']
const TYPES = ['reps', 'distance', 'duration']
const SET_VALUE_KEYS = ['reps', 'load', 'distanceKm', 'durationSec', 'speedKmh', 'inclinePct'] as const

function parseBackup(jsonText: string): ParsedBackup {
  let raw: unknown
  try {
    raw = JSON.parse(jsonText)
  } catch {
    return fail('JSON として読めません')
  }
  if (!isObject(raw) || raw.version !== 1) return fail('対応していない形式です')
  const { exercises: rawExercises, workouts: rawWorkouts, bodyLogs: rawBodyLogs, settings: rawSettings } = raw
  if (!Array.isArray(rawExercises) || !Array.isArray(rawWorkouts) || !Array.isArray(rawBodyLogs) ||
    !isObject(rawSettings)) {
    return fail('必要な項目がありません')
  }

  const ids = new Set<string>()
  const claim = (id: unknown): string => {
    if (!isString(id) || ids.has(id)) return fail('ID が不正か重複しています')
    ids.add(id)
    return id
  }

  const exercises: Exercise[] = rawExercises.map((e) => {
    if (!isObject(e) || !isString(e.name) || !CATEGORIES.includes(e.category as string) ||
      !TYPES.includes(e.type as string) || typeof e.archived !== 'boolean') {
      return fail('種目のデータが不正です')
    }
    return { id: claim(e.id), name: e.name, category: e.category, type: e.type, archived: e.archived } as Exercise
  })
  const exerciseById = new Map(exercises.map((e) => [e.id, e]))

  const workouts: Workout[] = []
  const sets: SetRecord[] = []
  for (const w of rawWorkouts) {
    if (!isObject(w) || !isNumber(w.startedAt) || !(w.endedAt === null || isNumber(w.endedAt)) ||
      typeof w.note !== 'string' || !Array.isArray(w.sets)) {
      return fail('ワークアウトのデータが不正です')
    }
    const workoutId = claim(w.id)
    workouts.push({ id: workoutId, startedAt: w.startedAt, endedAt: w.endedAt as number | null, note: w.note })
    for (const s of w.sets) {
      if (!isObject(s) || !isNumber(s.order)) return fail('セットのデータが不正です')
      const exercise = exerciseById.get(s.exerciseId as string)
      if (!exercise) return fail('セットが存在しない種目を指しています')
      const record: SetRecord = { id: claim(s.id), workoutId, exerciseId: exercise.id, order: s.order }
      for (const key of SET_VALUE_KEYS) {
        if (s[key] !== undefined) (record as unknown as Record<string, unknown>)[key] = s[key]
      }
      if (record.load !== undefined && typeof record.load !== 'string') return fail('セットのデータが不正です')
      if (validateSetValues(exercise.type, record)) return fail('セットの値が不正です')
      sets.push(record)
    }
  }
  if (workouts.filter((w) => w.endedAt === null).length > 1) return fail('記録中のワークアウトが複数あります')

  const dates = new Set<string>()
  const bodyLogs: BodyLog[] = rawBodyLogs.map((b) => {
    if (!isObject(b) || typeof b.date !== 'string' || !DATE_KEY.test(b.date) || dates.has(b.date) ||
      !isNumber(b.weightKg) || validateWeightKg(b.weightKg)) {
      return fail('体重のデータが不正です')
    }
    dates.add(b.date)
    return { date: b.date, weightKg: b.weightKg }
  })

  const settings: Array<{ key: string; value: unknown }> = []
  for (const key of SETTING_KEYS) {
    const value = rawSettings[key]
    if (value === undefined) continue
    const expected = key === 'targetDate' ? 'string' : 'number'
    if (typeof value !== expected || validateSetting(key, value as never)) return fail('設定の値が不正です')
    settings.push({ key, value })
  }

  return { exercises, workouts, sets, bodyLogs, settings }
}

export async function importData(jsonText: string): Promise<void> {
  const parsed = parseBackup(jsonText)
  await db.transaction('rw', [db.exercises, db.workouts, db.sets, db.bodyLogs, db.settings], async () => {
    await Promise.all([db.exercises.clear(), db.workouts.clear(), db.sets.clear(), db.bodyLogs.clear(),
      db.settings.clear()])
    await db.exercises.bulkAdd(parsed.exercises)
    await db.workouts.bulkAdd(parsed.workouts)
    await db.sets.bulkAdd(parsed.sets)
    await db.bodyLogs.bulkAdd(parsed.bodyLogs)
    await db.settings.bulkAdd(parsed.settings)
  })
}
