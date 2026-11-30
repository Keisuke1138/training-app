import Dexie, { type Table } from 'dexie'
import type { BodyLog, Exercise, SetRecord, Workout } from '../domain/types'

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

  constructor() {
    super('training-app')
    this.version(1).stores({
      exercises: 'id',
      workouts: 'id, startedAt',
      sets: 'id, workoutId, exerciseId',
      bodyLogs: 'date',
      settings: 'key',
    })
  }
}

export const db = new AppDB()
