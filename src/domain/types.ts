export type ExerciseCategory = 'bodyweight' | 'band' | 'cardio' | 'other'
export type ExerciseType = 'reps' | 'distance' | 'duration'

export interface Exercise {
  id: string
  name: string
  category: ExerciseCategory
  type: ExerciseType
  archived: boolean
  poseKey?: PoseKey
}

export interface Workout {
  id: string
  startedAt: number
  endedAt: number | null
  note: string
  routineId?: string
}

export interface SetValues {
  reps?: number
  load?: string
  distanceKm?: number
  durationSec?: number
  speedKmh?: number
  inclinePct?: number
}

export interface SetRecord extends SetValues {
  id: string
  workoutId: string
  exerciseId: string
  order: number
}

export interface BodyLog {
  date: string
  weightKg: number
}

export interface Settings {
  heightCm?: number
  targetWeightKg?: number
  targetDate?: string
  weeklyWorkoutTarget?: number
  weeklyCardioKmTarget?: number
  restTimerSec: number
  guideTempo?: 'slow' | 'normal' | 'fast'
  guideVoice?: boolean
}

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  bodyweight: '自重',
  band: 'チューブ',
  cardio: '有酸素',
  other: 'その他',
}

export const TYPE_LABELS: Record<ExerciseType, string> = {
  reps: '回数',
  distance: '距離×時間',
  duration: '時間',
}

export type PoseKey = 'pushup' | 'squat' | 'lunge' | 'crunch' | 'backExtension' | 'plank' | 'stretch' | 'bandRow'
  | 'bandChestPress' | 'bandShoulderPress' | 'bandCurl' | 'bandSquat' | 'run' | 'walk'
  | 'hipLift' | 'calfRaise' | 'bandTriceps'

export interface RoutineItem {
  exerciseId: string
  sets: number
  reps?: number
  durationSec?: number
  distanceKm?: number
}

export interface Routine {
  order?: number
  id: string
  name: string
  items: RoutineItem[]
}

export interface ScheduleEntry {
  weekday: number
  routineId: string
}

