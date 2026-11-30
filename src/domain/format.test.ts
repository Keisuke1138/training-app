import { formatDuration, formatSet } from './format'

test('formatDuration', () => {
  expect(formatDuration(65)).toBe('1:05')
  expect(formatDuration(3600)).toBe('1:00:00')
  expect(formatDuration(0)).toBe('0:00')
})

test('formatSet', () => {
  expect(formatSet('reps', { reps: 12 })).toBe('12回')
  expect(formatSet('reps', { reps: 12, load: '赤' })).toBe('12回(赤)')
  expect(formatSet('distance', { distanceKm: 3, durationSec: 1200 })).toBe('3 km / 20:00')
  expect(formatSet('distance', { distanceKm: 3, durationSec: 1200, speedKmh: 9, inclinePct: 2 })).toBe(
    '3 km / 20:00(9 km/h・傾斜2%)',
  )
  expect(formatSet('duration', { durationSec: 90 })).toBe('1:30')
})
