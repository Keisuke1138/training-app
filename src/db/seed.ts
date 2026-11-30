import type { Exercise, ExerciseCategory, ExerciseType } from '../domain/types'
import { POSE_KEY_BY_SEED_NAME } from '../domain/presets'
import { db } from './db'

const SEED: Array<[string, ExerciseCategory, ExerciseType]> = [
  ['腕立て伏せ', 'bodyweight', 'reps'],
  ['スクワット', 'bodyweight', 'reps'],
  ['ランジ', 'bodyweight', 'reps'],
  ['腹筋(クランチ)', 'bodyweight', 'reps'],
  ['バックエクステンション', 'bodyweight', 'reps'],
  ['プランク', 'bodyweight', 'duration'],
  ['ストレッチ', 'bodyweight', 'duration'],
  ['チューブロウ', 'band', 'reps'],
  ['チューブチェストプレス', 'band', 'reps'],
  ['チューブショルダープレス', 'band', 'reps'],
  ['チューブカール', 'band', 'reps'],
  ['チューブスクワット', 'band', 'reps'],
  ['ルームランナー(ラン)', 'cardio', 'distance'],
  ['ルームランナー(ウォーク)', 'cardio', 'distance'],
  ['ヒップリフト', 'bodyweight', 'reps'],
  ['カーフレイズ', 'bodyweight', 'reps'],
  ['チューブトライセプス', 'band', 'reps'],
]

export async function ensureSeeded(): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    if ((await db.exercises.count()) > 0) return
    const rows: Exercise[] = SEED.map(([name, category, type]) => ({
      id: crypto.randomUUID(),
      name,
      category,
      type,
      archived: false,
      poseKey: POSE_KEY_BY_SEED_NAME[name],
    }))
    await db.exercises.bulkAdd(rows)
  })
}

