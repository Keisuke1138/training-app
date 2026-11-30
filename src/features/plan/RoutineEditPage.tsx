import { useLiveQuery } from 'dexie-react-hooks'
import { useParams } from 'react-router-dom'
import { listExercises } from '../../data/exercises'
import { getRoutine } from '../../data/routines'
import RoutineEditor from './RoutineEditor'

export default function RoutineEditPage() {
  const { id = 'new' } = useParams()
  const data = useLiveQuery(async () => ({
    routine: id === 'new' ? undefined : await getRoutine(id),
    exercises: await listExercises({ includeArchived: true })
  }), [id])
  if (!data) return null
  if (id !== 'new' && !data.routine) return <p>メニューが見つかりません</p>
  return <RoutineEditor key={id} routine={data.routine} exercises={data.exercises} />
}
