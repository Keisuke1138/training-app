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
  'ヒップリフト': 'hipLift',
  'カーフレイズ': 'calfRaise',
  'チューブトライセプス': 'bandTriceps',
}

export interface PresetRoutine {
  name: string
  items: Array<{ exerciseName: string; sets: number; reps?: number; durationSec?: number; distanceKm?: number }>
}

export interface PresetPlan {
  key: string
  name: string
  group: 'daily' | 'weekly'
  focus?: string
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
  { key: 'fullbody3', name: '全身 週3回', group: 'weekly', description: '全身を週3回鍛える', routines: [a, b],
    week: ['全身A', null, '全身B', null, '全身A', null, null] },
  { key: 'fullbody5', name: '全身+有酸素 週5回', group: 'weekly', description: '全身と有酸素を組み合わせる', routines: [a, b, run20],
    week: ['全身A', 'ラン20分', '全身B', 'ラン20分', '全身A', null, null] },
  { key: 'cardio4', name: '有酸素中心 週4回', group: 'weekly', description: '有酸素運動を中心に行う', routines: [run30, walk40, a],
    week: ['ラン30分', null, 'ウォーク40分', null, 'ラン30分', '全身A', null] },
]

const dailyRoutines: PresetRoutine[] = [
  { name: '上半身(押す)', items: [
    { exerciseName: '腕立て伏せ', sets: 3, reps: 10 },
    { exerciseName: 'チューブチェストプレス', sets: 3, reps: 12 },
    { exerciseName: 'チューブショルダープレス', sets: 3, reps: 12 },
    { exerciseName: 'チューブトライセプス', sets: 3, reps: 12 },
  ] },
  { name: '下半身', items: [
    { exerciseName: 'スクワット', sets: 3, reps: 15 }, { exerciseName: 'ランジ', sets: 3, reps: 10 },
    { exerciseName: 'ヒップリフト', sets: 3, reps: 15 }, { exerciseName: 'カーフレイズ', sets: 3, reps: 15 },
  ] },
  { name: '上半身(引く)', items: [
    { exerciseName: 'チューブロウ', sets: 3, reps: 12 }, { exerciseName: 'チューブカール', sets: 3, reps: 12 },
    { exerciseName: 'バックエクステンション', sets: 3, reps: 12 },
  ] },
  { name: '有酸素+お腹', items: [
    { exerciseName: 'ルームランナー(ラン)', sets: 1, distanceKm: 3, durationSec: 1200 },
    { exerciseName: 'プランク', sets: 3, durationSec: 30 }, { exerciseName: '腹筋(クランチ)', sets: 3, reps: 15 },
  ] },
  { name: '有酸素30分', items: [{ exerciseName: 'ルームランナー(ラン)', sets: 1, distanceKm: 4, durationSec: 1800 }] },
  { name: '回復', items: [
    { exerciseName: 'ルームランナー(ウォーク)', sets: 1, distanceKm: 2.5, durationSec: 1800 },
    { exerciseName: 'ストレッチ', sets: 1, durationSec: 300 },
  ] },
  { name: '回復(長め)', items: [
    { exerciseName: 'ルームランナー(ウォーク)', sets: 1, distanceKm: 3.5, durationSec: 2400 },
    { exerciseName: 'ストレッチ', sets: 1, durationSec: 300 },
  ] },
  { name: '全身', items: [
    { exerciseName: '腕立て伏せ', sets: 3, reps: 10 }, { exerciseName: 'チューブスクワット', sets: 3, reps: 15 },
    { exerciseName: 'チューブロウ', sets: 3, reps: 12 }, { exerciseName: 'ヒップリフト', sets: 3, reps: 15 },
    { exerciseName: 'バックエクステンション', sets: 3, reps: 12 },
  ] },
  { name: '上半身(仕上げ)', items: [
    { exerciseName: '腕立て伏せ', sets: 3, reps: 10 }, { exerciseName: 'チューブロウ', sets: 3, reps: 12 },
    { exerciseName: 'チューブショルダープレス', sets: 3, reps: 12 },
    { exerciseName: 'チューブカール', sets: 3, reps: 12 }, { exerciseName: 'チューブトライセプス', sets: 3, reps: 12 },
  ] },
  { name: '下半身(仕上げ)', items: [
    { exerciseName: 'チューブスクワット', sets: 3, reps: 15 }, { exerciseName: 'ランジ', sets: 3, reps: 10 },
    { exerciseName: 'ヒップリフト', sets: 3, reps: 15 }, { exerciseName: 'カーフレイズ', sets: 3, reps: 15 },
  ] },
  { name: '体幹', items: [
    { exerciseName: 'プランク', sets: 3, durationSec: 40 }, { exerciseName: '腹筋(クランチ)', sets: 3, reps: 20 },
    { exerciseName: 'バックエクステンション', sets: 3, reps: 12 }, { exerciseName: 'ヒップリフト', sets: 3, reps: 15 },
  ] },
]

const dailyPlans: Array<{ key: string; focus: string; week: string[] }> = [
  { key: 'daily-balance', focus: 'バランス',
    week: ['上半身(押す)', '有酸素+お腹', '下半身', '上半身(引く)', '有酸素+お腹', '全身', '回復'] },
  { key: 'daily-upper', focus: '上半身重視',
    week: ['上半身(押す)', '有酸素+お腹', '下半身', '上半身(引く)', '有酸素+お腹', '上半身(仕上げ)', '回復'] },
  { key: 'daily-lower', focus: '下半身重視',
    week: ['上半身(押す)', '有酸素+お腹', '下半身', '上半身(引く)', '有酸素+お腹', '下半身(仕上げ)', '回復'] },
  { key: 'daily-core', focus: 'お腹重視',
    week: ['上半身(押す)', '有酸素+お腹', '下半身', '上半身(引く)', '有酸素30分', '体幹', '回復'] },
  { key: 'daily-cardio', focus: '脂肪燃焼',
    week: ['上半身(押す)', '有酸素30分', '下半身', '上半身(引く)', '有酸素30分', '全身', '回復(長め)'] },
]

PRESET_PLANS.push(...dailyPlans.map(({ key, focus, week }) => ({
  key, focus, week, group: 'daily' as const, name: `毎日プラン（${focus}）`, description: focus,
  routines: dailyRoutines.filter((routine) => week.includes(routine.name)),
})))
