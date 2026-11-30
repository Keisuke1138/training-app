import type { ExerciseType, SetValues } from './types'

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const rest = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${rest}` : `${m}:${rest}`
}

export function formatDate(epochMs: number): string {
  const d = new Date(epochMs)
  const week = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()]
  return `${d.getMonth() + 1}/${d.getDate()}(${week})`
}

export function formatSet(type: ExerciseType, s: SetValues): string {
  if (type === 'reps') {
    return s.load ? `${s.reps}回(${s.load})` : `${s.reps}回`
  }
  if (type === 'distance') {
    const base = `${s.distanceKm} km / ${formatDuration(s.durationSec ?? 0)}`
    const extras: string[] = []
    if (s.speedKmh !== undefined) extras.push(`${s.speedKmh} km/h`)
    if (s.inclinePct !== undefined) extras.push(`傾斜${s.inclinePct}%`)
    return extras.length > 0 ? `${base}(${extras.join('・')})` : base
  }
  return formatDuration(s.durationSec ?? 0)
}
