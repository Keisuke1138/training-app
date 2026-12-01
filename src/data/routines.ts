import { db } from '../db/db'
import { PRESET_PLANS } from '../domain/presets'
import { BODY_PARTS, buildFocusRoutineItems, type BodyPartKey } from '../domain/muscles'
import type { Routine, RoutineItem, ScheduleEntry, Workout } from '../domain/types'
import { validateSetValues } from '../domain/validation'
import { startWorkout } from './workouts'

export async function startFocusWorkout(part: BodyPartKey, now?: number): Promise<Workout> {
  const routine = await db.transaction('rw', db.routines, db.exercises, async () => {
    const items = buildFocusRoutineItems(part, await db.exercises.toArray())
    if (items.length === 0) throw new Error('この部位の種目がありません')
    const name = `${BODY_PARTS.find((item) => item.key === part)!.label}トレーニング`
    const existing = await db.routines.filter((item) => item.name === name).first()
    return saveRoutine({ id: existing?.id, name, items })
  })
  return startWorkout(now, routine.id)
}

export async function listRoutines(): Promise<Routine[]> {
  const routines = await db.routines.toArray()
  return routines.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

export async function getRoutine(id: string): Promise<Routine | undefined> {
  return db.routines.get(id)
}

export async function saveRoutine(input: { id?: string; name: string; items: RoutineItem[] }): Promise<Routine> {
  return db.transaction('rw', db.routines, db.exercises, async () => {
    const name = input.name.trim()
    if (!name) throw new Error('入力が不正です')
    for (const item of input.items) {
      const exercise = await db.exercises.get(item.exerciseId)
      if (!exercise) throw new Error('入力が不正です')
      if (!Number.isInteger(item.sets) || item.sets < 1) throw new Error('入力が不正です')
      const error = validateSetValues(exercise.type, item)
      if (error) throw new Error(error)
    }
    const existing = input.id ? await db.routines.get(input.id) : undefined
    const all = await db.routines.toArray()
    const order = existing?.order ?? Math.max(-1, ...all.map((item) => item.order ?? 0)) + 1
    const routine = { id: input.id ?? crypto.randomUUID(), name, items: input.items, order }
    await db.routines.put(routine)
    return routine
  })
}

export async function setRoutineItemTarget(
  routineId: string, exerciseId: string, field: 'reps' | 'durationSec', value: number,
): Promise<void> {
  if (!Number.isInteger(value) || value < 1) throw new Error('目標値が正しくありません')
  await db.transaction('rw', db.routines, async () => {
    const routine = await db.routines.get(routineId)
    const index = routine?.items.findIndex((item) => item.exerciseId === exerciseId) ?? -1
    if (!routine || index < 0) return
    routine.items[index] = { ...routine.items[index], [field]: value }
    await db.routines.put(routine)
  })
}

export async function deleteRoutine(id: string): Promise<void> {
  await db.transaction('rw', db.routines, db.schedule, async () => {
    await db.routines.delete(id)
    await db.schedule.filter((entry) => entry.routineId === id).delete()
  })
}

export async function getSchedule(): Promise<ScheduleEntry[]> {
  return db.schedule.orderBy('weekday').toArray()
}

export async function setScheduleDay(weekday: number, routineId: string | null): Promise<void> {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw new Error('入力が不正です')
  await db.transaction('rw', db.schedule, db.routines, async () => {
    if (routineId === null) await db.schedule.delete(weekday)
    else {
      if (!await db.routines.get(routineId)) throw new Error('入力が不正です')
      await db.schedule.put({ weekday, routineId })
    }
  })
}

export async function applyPreset(key: string): Promise<void> {
  const preset = PRESET_PLANS.find((plan) => plan.key === key)
  if (!preset) throw new Error('入力が不正です')
  await db.transaction('rw', db.exercises, db.routines, db.schedule, async () => {
    const exercises = await db.exercises.toArray()
    const routines = preset.routines.map((template, order) => ({
      order,
      id: crypto.randomUUID(),
      name: template.name,
      items: template.items.flatMap(({ exerciseName, ...item }) => {
        const exercise = exercises.find((e) => e.name === exerciseName && !e.archived)
        return exercise ? [{ ...item, exerciseId: exercise.id }] : []
      }),
    }))
    const schedule = preset.week.flatMap((name, weekday) => {
      const routine = routines.find((r) => r.name === name)
      return routine ? [{ weekday, routineId: routine.id }] : []
    })
    await db.schedule.clear()
    await db.routines.clear()
    await db.routines.bulkAdd(routines)
    await db.schedule.bulkAdd(schedule)
  })
}
