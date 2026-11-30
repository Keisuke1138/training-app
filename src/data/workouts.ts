import { db } from '../db/db'
import { previousSets } from '../domain/calc'
import type { SetRecord, SetValues, Workout } from '../domain/types'
import { normalizeSetValues, validateSetValues } from '../domain/validation'

async function checkedValues(exerciseId: string, values: SetValues): Promise<SetValues> {
  const exercise = await db.exercises.get(exerciseId)
  if (!exercise) throw new Error('種目が見つかりません')
  const error = validateSetValues(exercise.type, values)
  if (error) throw new Error(error)
  return normalizeSetValues(exercise.type, values)
}

export async function getActiveWorkout(): Promise<Workout | undefined> {
  return db.workouts.filter((w) => w.endedAt === null).first()
}

export async function startWorkout(now: number = Date.now(), routineId?: string): Promise<Workout> {
  return db.transaction('rw', db.workouts, async () => {
    const active = await getActiveWorkout()
    if (active) return active
    const workout: Workout = { id: crypto.randomUUID(), startedAt: now, endedAt: null, note: '',
      ...(routineId === undefined ? {} : { routineId }) }
    await db.workouts.add(workout)
    return workout
  })
}

export async function finishWorkout(id: string, now: number = Date.now()): Promise<boolean> {
  return db.transaction('rw', db.workouts, db.sets, async () => {
    const count = await db.sets.where('workoutId').equals(id).count()
    if (count === 0) {
      await db.workouts.delete(id)
      return false
    }
    await db.workouts.update(id, { endedAt: now })
    return true
  })
}

export async function listFinishedWorkouts(): Promise<Workout[]> {
  const all = await db.workouts.orderBy('startedAt').reverse().toArray()
  return all.filter((w) => w.endedAt !== null)
}

export async function getWorkout(id: string): Promise<Workout | undefined> {
  return db.workouts.get(id)
}

export async function updateWorkoutNote(id: string, note: string): Promise<void> {
  await db.workouts.update(id, { note })
}

export async function deleteWorkout(id: string): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    await db.sets.where('workoutId').equals(id).delete()
    await db.workouts.delete(id)
  })
}

export async function listSets(workoutId: string): Promise<SetRecord[]> {
  return db.sets.where('workoutId').equals(workoutId).sortBy('order')
}

export async function listAllSets(): Promise<SetRecord[]> {
  return db.sets.toArray()
}

export async function addSet(workoutId: string, exerciseId: string, values: SetValues): Promise<SetRecord> {
  return db.transaction('rw', db.sets, db.exercises, async () => {
    const clean = await checkedValues(exerciseId, values)
    const existing = await db.sets.where('workoutId').equals(workoutId).toArray()
    const order = existing.reduce((max, s) => Math.max(max, s.order), 0) + 1
    const record: SetRecord = { id: crypto.randomUUID(), workoutId, exerciseId, order, ...clean }
    await db.sets.add(record)
    return record
  })
}

export async function updateSet(id: string, values: SetValues): Promise<void> {
  await db.transaction('rw', db.sets, db.exercises, async () => {
    const current = await db.sets.get(id)
    if (!current) throw new Error('セットが見つかりません')
    const clean = await checkedValues(current.exerciseId, values)
    await db.sets.put({
      id: current.id,
      workoutId: current.workoutId,
      exerciseId: current.exerciseId,
      order: current.order,
      ...clean,
    })
  })
}

export async function deleteSet(id: string): Promise<void> {
  await db.sets.delete(id)
}

export async function getPreviousSets(exerciseId: string, currentWorkoutId: string | null): Promise<SetRecord[]> {
  const [workouts, sets] = await Promise.all([
    db.workouts.toArray(),
    db.sets.where('exerciseId').equals(exerciseId).toArray(),
  ])
  return previousSets(exerciseId, currentWorkoutId, workouts, sets)
}
