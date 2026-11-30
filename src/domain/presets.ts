import type { PoseKey } from './types'

export const POSE_KEY_BY_SEED_NAME: Record<string, PoseKey> = {
  '腕立て伏せ': 'pushup',
  'スクワット': 'squat',
  'ランジ': 'lunge',
  '腹筋(クランチ)': 'crunch',
  'バックエクステンション': 'backExtension',
  'プランク': 'plank',
  'ストレッチ': 'stretch',
  'チューブロウ': 'bandRow',
  'チューブチェストプレス': 'bandChestPress',
  'チューブショルダープレス': 'bandShoulderPress',
  'チューブカール': 'bandCurl',
  'チューブスクワット': 'bandSquat',
  'ルームランナー(ラン)': 'run',
  'ルームランナー(ウォーク)': 'walk',
}

export interface PresetRoutine {
  name: string
  items: Array<{ exerciseName: string; sets: number; reps?: number; durationSec?: number; distanceKm?: number }>
}

export interface PresetPlan {
  key: string
  name: string
  description: string
  routines: PresetRoutine[]
  week: (string | null)[]
}

const a: PresetRoutine = { name: '全身A', items: [
  { exerciseName: '腕立て伏せ', sets: 3, reps: 10 },
  { exerciseName: 'スクワット', sets: 3, reps: 15 },
  { exerciseName: 'チューブロウ', sets: 3, reps: 12 },
  { exerciseName: 'プランク', sets: 3, durationSec: 30 },
] }
const b: PresetRoutine = { name: '全身B', items: [
  { exerciseName: 'ランジ', sets: 3, reps: 10 },
  { exerciseName: 'チューブショルダープレス', sets: 3, reps: 12 },
  { exerciseName: '腹筋(クランチ)', sets: 3, reps: 15 },
  { exerciseName: 'バックエクステンション', sets: 3, reps: 12 },
] }
const run20: PresetRoutine = { name: 'ラン20分', items: [
  { exerciseName: 'ルームランナー(ラン)', sets: 1, distanceKm: 3, durationSec: 1200 },
] }
const run30: PresetRoutine = { name: 'ラン30分', items: [
  { exerciseName: 'ルームランナー(ラン)', sets: 1, distanceKm: 4, durationSec: 1800 },
] }
const walk40: PresetRoutine = { name: 'ウォーク40分', items: [
  { exerciseName: 'ルームランナー(ウォーク)', sets: 1, distanceKm: 3.5, durationSec: 2400 },
] }
export const PRESET_PLANS: PresetPlan[] = [
  { key: 'fullbody3', name: '全身 週3回', description: '全身を週3回鍛える', routines: [a, b],
    week: ['全身A', null, '全身B', null, '全身A', null, null] },
  { key: 'fullbody5', name: '全身+有酸素 週5回', description: '全身と有酸素を組み合わせる', routines: [a, b, run20],
    week: ['全身A', 'ラン20分', '全身B', 'ラン20分', '全身A', null, null] },
  { key: 'cardio4', name: '有酸素中心 週4回', description: '有酸素運動を中心に行う', routines: [run30, walk40, a],
    week: ['ラン30分', null, 'ウォーク40分', null, 'ラン30分', '全身A', null] },
]
