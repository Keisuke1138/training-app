import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { listBodyLogs } from '../../data/body'
import { listExercises } from '../../data/exercises'
import { getSettings } from '../../data/settings'
import { listAllSets, listFinishedWorkouts } from '../../data/workouts'
import RecordTabs from '../../ui/RecordTabs'
import { useStableValue } from '../../ui/useStableValue'
import StreakSection from './StreakSection'
import WeightSection from './WeightSection'
import ExerciseSection from './ExerciseSection'
import BalanceSection from './BalanceSection'
import CardioSection from './CardioSection'

export default function StatsPage() {
  const latest = useLiveQuery(async () => ({
    workouts: await listFinishedWorkouts(),
    sets: await listAllSets(),
    exercises: await listExercises({ includeArchived: true }),
    logs: await listBodyLogs(),
    settings: await getSettings(),
  }), [])
  const data = useStableValue(latest)
  const [now] = useState(() => new Date())
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">記録</h1>
    <RecordTabs current="stats" />
    {data && <>
      <StreakSection workouts={data.workouts} now={now} target={data.settings.weeklyWorkoutTarget} />
      <WeightSection logs={data.logs} now={now} target={data.settings.targetWeightKg} />
      <ExerciseSection exercises={data.exercises} workouts={data.workouts} sets={data.sets} />
      <BalanceSection exercises={data.exercises} workouts={data.workouts} sets={data.sets} now={now} />
      <CardioSection workouts={data.workouts} sets={data.sets} now={now} target={data.settings.weeklyCardioKmTarget} />
    </>}
  </div>
}
