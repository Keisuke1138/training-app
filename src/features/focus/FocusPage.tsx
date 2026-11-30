import { Suspense, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { listExercises } from '../../data/exercises'
import { startFocusWorkout } from '../../data/routines'
import { BODY_PARTS, exercisesForPart, formatMuscles, MUSCLE_LABELS, musclesOf } from '../../domain/muscles'
import Button from '../../ui/Button'
import Card from '../../ui/Card'
import SectionHeading from '../../ui/SectionHeading'
import { TrainerStageLazy } from '../guide/lazy'

export default function FocusPage() {
  const navigate = useNavigate()
  const exercises = useLiveQuery(() => listExercises(), [])
  const [key, setKey] = useState(BODY_PARTS[0].key)
  const [error, setError] = useState('')
  const part = BODY_PARTS.find(item => item.key === key)!
  const entries = exercisesForPart(key, exercises ?? [])

  async function start() {
    try {
      setError('')
      await startFocusWorkout(key)
      navigate('/session')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'エラーが発生しました')
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">部位から選ぶ</h1>
      <div className="grid grid-cols-4 gap-2">
        {BODY_PARTS.map(item => (
          <Button
            key={item.key}
            variant="secondary"
            className="px-1"
            aria-pressed={item.key === key}
            onClick={() => setKey(item.key)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      <Suspense fallback={<p className="text-slate-400">読み込み中</p>}>
        <TrainerStageLazy
          poseKey="squat"
          poseT={0}
          highlight={{ primary: part.muscles, secondary: [] }}
          view={part.view}
        />
      </Suspense>
      <p className="text-sm text-slate-400">{part.muscles.map(muscle => MUSCLE_LABELS[muscle]).join('・')}</p>
      <section className="space-y-2">
        <SectionHeading>効く種目</SectionHeading>
        {exercises && entries.length === 0 && <p>この部位の種目がありません</p>}
        {entries.map(({ exercise, role }) => (
          <Card key={exercise.id}>
            <div className="flex justify-between gap-2">
              <span>{exercise.name}</span>
              {role === 'secondary' && <span className="text-sm text-slate-400">補助</span>}
            </div>
            <p className="text-sm text-slate-400">{formatMuscles(musclesOf(exercise)!)}</p>
          </Card>
        ))}
      </section>
      {error && <p role="alert">{error}</p>}
      <Button className="w-full disabled:opacity-50" disabled={!entries.length} onClick={() => void start()}>
        この部位をトレーニング
      </Button>
    </div>
  )
}
