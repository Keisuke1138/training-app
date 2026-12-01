import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { listBodyLogs } from '../../data/body'
import { listExercises } from '../../data/exercises'
import { getSchedule, listRoutines } from '../../data/routines'
import { getSettings } from '../../data/settings'
import { listAllSets, listFinishedWorkouts } from '../../data/workouts'
import type { CoachInput } from '../../domain/coach'
import { useStableValue } from '../../ui/useStableValue'

export function useCoachInput(): CoachInput | undefined {
  const [now] = useState(() => new Date())
  const latest = useLiveQuery(async () => ({
    exercises: await listExercises({ includeArchived: true }),
    workouts: await listFinishedWorkouts(),
    sets: await listAllSets(),
    bodyLogs: await listBodyLogs(),
    settings: await getSettings(),
    routines: await listRoutines(),
    schedule: await getSchedule(),
  }), [])
  const data = useStableValue(latest)
  return data ? { ...data, now } : undefined
}
