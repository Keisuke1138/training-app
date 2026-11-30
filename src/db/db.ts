import Dexie, { type Table } from 'dexie'
import type { BodyLog, Exercise, Routine, ScheduleEntry, SetRecord, Workout } from '../domain/types'
import { POSE_KEY_BY_SEED_NAME } from '../domain/presets'

export interface SettingRow {
  key: string
  value: unknown
}

export class AppDB extends Dexie {
  exercises!: Table<Exercise, string>
  workouts!: Table<Workout, string>
  sets!: Table<SetRecord, string>
  bodyLogs!: Table<BodyLog, string>
  settings!: Table<SettingRow, string>
  routines!: Table<Routine, string>
  schedule!: Table<ScheduleEntry, number>

  constructor(name = 'training-app') {
    super(name)
    this.version(1).stores({
      exercises: 'id',
      workouts: 'id, startedAt',
      sets: 'id, workoutId, exerciseId',
      bodyLogs: 'date',
      settings: 'key',
    })
    this.version(2).stores({ routines: 'id', schedule: 'weekday' }).upgrade(async (transaction) => {
      await transaction.table('exercises').toCollection().modify((exercise: Exercise) => {
        const poseKey = POSE_KEY_BY_SEED_NAME[exercise.name]
        if (poseKey) exercise.poseKey = poseKey
      })
    })
  }
}

export const db = new AppDB()
