import type { ExerciseType, SetValues } from './types'

const isPositive = (n: number | undefined): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0

export function validatePositive(n: number): string | null {
  return isPositive(n) ? null : '0より大きい数を入力してください'
}

export function validateWeightKg(n: number): string | null {
  return Number.isFinite(n) && n >= 20 && n <= 300 ? null : '体重は20〜300 kgで入力してください'
}

export function validateHeightCm(n: number): string | null {
  return Number.isFinite(n) && n >= 100 && n <= 250 ? null : '身長は100〜250 cmで入力してください'
}

export function validateSetValues(type: ExerciseType, v: SetValues): string | null {
  if (type === 'reps') {
    return isPositive(v.reps) && Number.isInteger(v.reps) ? null : '回数は1以上の整数で入力してください'
  }
  if (type === 'distance') {
    if (!isPositive(v.distanceKm)) return '距離は0より大きい数で入力してください'
    if (!isPositive(v.durationSec)) return '時間は0より大きい数で入力してください'
    if (v.speedKmh !== undefined && !isPositive(v.speedKmh)) return '速度は0より大きい数で入力してください'
    if (v.inclinePct !== undefined && !(Number.isFinite(v.inclinePct) && v.inclinePct >= 0)) {
      return '傾斜は0以上の数で入力してください'
    }
    return null
  }
  return isPositive(v.durationSec) ? null : '時間は0より大きい数で入力してください'
}

export function normalizeSetValues(type: ExerciseType, v: SetValues): SetValues {
  if (type === 'reps') {
    const load = v.load?.trim()
    return load ? { reps: v.reps, load } : { reps: v.reps }
  }
  if (type === 'distance') {
    const out: SetValues = { distanceKm: v.distanceKm, durationSec: v.durationSec }
    if (v.speedKmh !== undefined) out.speedKmh = v.speedKmh
    if (v.inclinePct !== undefined) out.inclinePct = v.inclinePct
    return out
  }
  return { durationSec: v.durationSec }
}
