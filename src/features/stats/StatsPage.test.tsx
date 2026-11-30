import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { saveBodyLog } from '../../data/body'
import { addExercise } from '../../data/exercises'
import { addSet, finishWorkout, startWorkout } from '../../data/workouts'
import { toDateKey } from '../../domain/calc'
import { resetDb } from '../../test/resetDb'
import StatsPage from './StatsPage'

beforeEach(resetDb)

function showPage() {
  render(<MemoryRouter><StatsPage /></MemoryRouter>)
}

test('記録がないとき案内を表示する', async () => {
  showPage()
  expect(await screen.findByText('体重を記録するとグラフが表示されます')).toBeInTheDocument()
  expect(screen.getByText('トレーニングを記録するとグラフが表示されます')).toBeInTheDocument()
  expect(screen.getByText('直近4週間の記録がありません')).toBeInTheDocument()
  expect(screen.getByText('有酸素運動を記録するとグラフが表示されます')).toBeInTheDocument()
})

test('記録と期間切り替え、種目ごとの自己ベストを表示する', async () => {
  const now = Date.now()
  const first = await addExercise({ name: '腕立て', category: 'bodyweight', type: 'reps' })
  const second = await addExercise({ name: 'スクワット', category: 'bodyweight', type: 'reps' })
  const workout = await startWorkout(now - 10000)
  await addSet(workout.id, first.id, { reps: 15 })
  await addSet(workout.id, second.id, { reps: 8 })
  await finishWorkout(workout.id, now - 5000)
  await saveBodyLog(toDateKey(new Date(now)), 68.2)
  const user = userEvent.setup()
  showPage()
  expect(await screen.findByText('連続 1 日')).toBeInTheDocument()
  expect(screen.getByText('最新 68.2 kg')).toBeInTheDocument()
  const select = screen.getByRole('combobox', { name: '種目' })
  await user.selectOptions(select, first.id)
  expect(screen.getByText(/自己ベスト 15回（/)).toBeInTheDocument()
  await user.selectOptions(select, second.id)
  expect(screen.getByText(/自己ベスト 8回（/)).toBeInTheDocument()
  const weight = screen.getByRole('region', { name: '体重' })
  expect(within(weight).getByRole('button', { name: '3か月' })).toHaveAttribute('aria-pressed', 'true')
  await user.click(within(weight).getByRole('button', { name: '1か月' }))
  expect(within(weight).getByRole('button', { name: '1か月' })).toHaveAttribute('aria-pressed', 'true')
})
