import { db } from '../db/db'
import type { Exercise, ExerciseCategory, ExerciseType } from '../domain/types'

const CATEGORY_ORDER: ExerciseCategory[] = ['bodyweight', 'band', 'cardio', 'other']

function requireName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('種目名を入力してください')
  return trimmed
}

export async function listExercises(opts: { includeArchived?: boolean } = {}): Promise<Exercise[]> {
  const all = await db.exercises.toArray()
  return all
    .filter((e) => opts.includeArchived || !e.archived)
    .sort(
      (a, b) =>
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'ja'),
    )
}

export async function addExercise(input: {
  name: string
  category: ExerciseCategory
  type: ExerciseType
}): Promise<Exercise> {
  const exercise: Exercise = {
    id: crypto.randomUUID(),
    name: requireName(input.name),
    category: input.category,
    type: input.type,
    archived: false,
  }
  await db.exercises.add(exercise)
  return exercise
}

export async function renameExercise(id: string, name: string): Promise<void> {
  await db.exercises.update(id, { name: requireName(name) })
}

export async function setExerciseArchived(id: string, archived: boolean): Promise<void> {
  await db.exercises.update(id, { archived })
}
