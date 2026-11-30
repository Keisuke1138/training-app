import {
  normalizeSetValues,
  validateHeightCm,
  validatePositive,
  validateSetValues,
  validateWeightKg,
} from './validation'

describe('validateSetValues', () => {
  test('reps: 1以上の整数だけ通す', () => {
    expect(validateSetValues('reps', { reps: 10 })).toBeNull()
    expect(validateSetValues('reps', { reps: 10, load: '赤' })).toBeNull()
    expect(validateSetValues('reps', { reps: 0 })).not.toBeNull()
    expect(validateSetValues('reps', { reps: 1.5 })).not.toBeNull()
    expect(validateSetValues('reps', {})).not.toBeNull()
    expect(validateSetValues('reps', { reps: NaN })).not.toBeNull()
  })

  test('distance: 距離と時間の両方が0より大きい', () => {
    expect(validateSetValues('distance', { distanceKm: 3, durationSec: 1200 })).toBeNull()
    expect(validateSetValues('distance', { distanceKm: 3 })).not.toBeNull()
    expect(validateSetValues('distance', { distanceKm: 0, durationSec: 1200 })).not.toBeNull()
    expect(validateSetValues('distance', { distanceKm: 3, durationSec: 1200, speedKmh: -1 })).not.toBeNull()
    expect(validateSetValues('distance', { distanceKm: 3, durationSec: 1200, inclinePct: 0 })).toBeNull()
  })

  test('duration: 時間が0より大きい', () => {
    expect(validateSetValues('duration', { durationSec: 60 })).toBeNull()
    expect(validateSetValues('duration', { durationSec: 0 })).not.toBeNull()
    expect(validateSetValues('duration', {})).not.toBeNull()
  })
})

describe('normalizeSetValues', () => {
  test('タイプに関係ない項目と空の項目を落とす', () => {
    expect(normalizeSetValues('reps', { reps: 10, load: '  ', distanceKm: 3 })).toEqual({ reps: 10 })
    expect(normalizeSetValues('reps', { reps: 10, load: ' 赤 ' })).toEqual({ reps: 10, load: '赤' })
    expect(normalizeSetValues('distance', { distanceKm: 3, durationSec: 1200, reps: 5, speedKmh: 9 })).toEqual({
      distanceKm: 3,
      durationSec: 1200,
      speedKmh: 9,
    })
    expect(normalizeSetValues('duration', { durationSec: 60, reps: 5 })).toEqual({ durationSec: 60 })
  })
})

test('validateWeightKg: 20〜300', () => {
  expect(validateWeightKg(19.9)).not.toBeNull()
  expect(validateWeightKg(20)).toBeNull()
  expect(validateWeightKg(300)).toBeNull()
  expect(validateWeightKg(300.1)).not.toBeNull()
  expect(validateWeightKg(NaN)).not.toBeNull()
})

test('validateHeightCm: 100〜250', () => {
  expect(validateHeightCm(99)).not.toBeNull()
  expect(validateHeightCm(100)).toBeNull()
  expect(validateHeightCm(250)).toBeNull()
  expect(validateHeightCm(251)).not.toBeNull()
})

test('validatePositive: 0より大きい有限の数', () => {
  expect(validatePositive(0.1)).toBeNull()
  expect(validatePositive(0)).not.toBeNull()
  expect(validatePositive(Infinity)).not.toBeNull()
})
