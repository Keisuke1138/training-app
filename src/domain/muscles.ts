import type { Exercise, PoseKey, RoutineItem } from './types'

export type MuscleKey = 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'lats' | 'lowerBack' | 'abs'
  | 'glutes' | 'quads' | 'hamstrings' | 'calves' | 'cardio'
export type BodyPartKey = 'chest' | 'shoulders' | 'arms' | 'back' | 'core' | 'hips' | 'legs' | 'stamina'

export const MUSCLE_LABELS: Record<MuscleKey, string> = {
  chest: '胸', shoulders: '肩', biceps: '力こぶ', triceps: '二の腕', lats: '背中', lowerBack: '腰', abs: 'お腹',
  glutes: 'お尻', quads: '太もも前', hamstrings: '太もも裏', calves: 'ふくらはぎ', cardio: '心肺',
}

export const BODY_PARTS: Array<{ key: BodyPartKey; label: string; muscles: MuscleKey[]; view: 'front' | 'back' }> = [
  { key: 'chest', label: '胸', muscles: ['chest'], view: 'front' },
  { key: 'shoulders', label: '肩', muscles: ['shoulders'], view: 'front' },
  { key: 'arms', label: '腕', muscles: ['biceps', 'triceps'], view: 'front' },
  { key: 'back', label: '背中', muscles: ['lats', 'lowerBack'], view: 'back' },
  { key: 'core', label: 'お腹', muscles: ['abs'], view: 'front' },
  { key: 'hips', label: 'お尻', muscles: ['glutes'], view: 'back' },
  { key: 'legs', label: '脚', muscles: ['quads', 'hamstrings', 'calves'], view: 'front' },
  { key: 'stamina', label: '持久力', muscles: ['cardio'], view: 'front' },
]

export const POSE_MUSCLES: Record<PoseKey, { primary: MuscleKey[]; secondary: MuscleKey[] }> = {
  pushup: { primary: ['chest', 'triceps'], secondary: ['shoulders', 'abs'] },
  squat: { primary: ['quads', 'glutes'], secondary: ['hamstrings'] },
  lunge: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'] },
  crunch: { primary: ['abs'], secondary: [] },
  backExtension: { primary: ['lowerBack'], secondary: ['glutes', 'hamstrings'] },
  plank: { primary: ['abs'], secondary: ['shoulders', 'lowerBack'] },
  stretch: { primary: [], secondary: ['hamstrings', 'lowerBack'] },
  bandRow: { primary: ['lats'], secondary: ['biceps', 'shoulders'] },
  bandChestPress: { primary: ['chest'], secondary: ['triceps', 'shoulders'] },
  bandShoulderPress: { primary: ['shoulders'], secondary: ['triceps'] },
  bandCurl: { primary: ['biceps'], secondary: [] },
  bandSquat: { primary: ['quads', 'glutes'], secondary: ['hamstrings'] },
  hipLift: { primary: ['glutes'], secondary: ['hamstrings', 'lowerBack'] },
  calfRaise: { primary: ['calves'], secondary: [] },
  bandTriceps: { primary: ['triceps'], secondary: [] },
  run: { primary: ['cardio'], secondary: ['quads', 'hamstrings', 'calves'] },
  walk: { primary: ['cardio'], secondary: ['quads', 'calves'] },
}

export function musclesOf(exercise: Exercise) {
  return exercise.poseKey ? POSE_MUSCLES[exercise.poseKey] : undefined
}

export function formatMuscles(m: { primary: MuscleKey[]; secondary: MuscleKey[] }): string {
  const primary = m.primary.map((key) => MUSCLE_LABELS[key]).join('・')
  const secondary = m.secondary.map((key) => MUSCLE_LABELS[key]).join('・')
  return primary ? `効く部位：${primary}${secondary ? `（補助：${secondary}）` : ''}` : secondary ? `補助：${secondary}` : ''
}

export function exercisesForPart(part: BodyPartKey, exercises: Exercise[]):
Array<{ exercise: Exercise; role: 'primary' | 'secondary' }> {
  const muscles = BODY_PARTS.find((item) => item.key === part)!.muscles
  const result: Array<{ exercise: Exercise; role: 'primary' | 'secondary' }> = []
  for (const exercise of exercises) {
    const entry = musclesOf(exercise)
    if (exercise.archived || !entry) continue
    if (muscles.some((muscle) => entry.primary.includes(muscle))) result.push({ exercise, role: 'primary' })
    else if (muscles.some((muscle) => entry.secondary.includes(muscle))) result.push({ exercise, role: 'secondary' })
  }
  return result.filter((entry) => entry.role === 'primary').concat(result.filter((entry) => entry.role === 'secondary'))
}

export function buildFocusRoutineItems(part: BodyPartKey, exercises: Exercise[]): RoutineItem[] {
  return exercisesForPart(part, exercises).slice(0, 4).map(({ exercise }) => {
    const exerciseId = exercise.id
    if (exercise.type === 'distance') return { exerciseId, sets: 1, distanceKm: 3, durationSec: 1200 }
    if (exercise.type === 'duration') return { exerciseId, sets: 3, durationSec: 30 }
    return { exerciseId, sets: 3, reps: exercise.poseKey === 'pushup' || exercise.poseKey === 'lunge' ? 10 : 12 }
  })
}
