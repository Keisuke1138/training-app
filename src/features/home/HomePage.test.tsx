import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { latestBodyLog, saveBodyLog } from '../../data/body'
import { addExercise } from '../../data/exercises'
import { setSetting } from '../../data/settings'
import { addSet, finishWorkout, startWorkout } from '../../data/workouts'
import { toDateKey } from '../../domain/calc'
import { resetDb } from '../../test/resetDb'
import HomePage from './HomePage'

beforeEach(resetDb)

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

test('何も設定していないときは目標の表示が出ない', async () => {
  renderHome()
  expect(await screen.findByRole('button', { name: 'メニューなしで記録' })).toBeInTheDocument()
  const body = screen.getByRole('region', { name: '体重' })
  expect(within(body).getByText('まだ記録がありません')).toBeInTheDocument()
  expect(within(body).queryByText(/BMI/)).not.toBeInTheDocument()
  expect(within(body).queryByText(/目標/)).not.toBeInTheDocument()
  const week = screen.getByRole('region', { name: '今週' })
  expect(within(week).getByText('トレーニング 0 回')).toBeInTheDocument()
  expect(within(week).getByText('有酸素 0 km')).toBeInTheDocument()
  expect(within(week).queryByText(/連続/)).not.toBeInTheDocument()
  expect(within(week).getByRole('link', { name: 'グラフを見る' })).toHaveAttribute('href', '/stats')
})

test('体重・目標・今週の進捗が表示される', async () => {
  const today = toDateKey(new Date())
  await saveBodyLog(today, 72.4)
  await setSetting('heightCm', 175)
  await setSetting('targetWeightKg', 70)
  await setSetting('weeklyWorkoutTarget', 3)
  await setSetting('weeklyCardioKmTarget', 10)
  const run = await addExercise({ name: 'ラン', category: 'cardio', type: 'distance' })
  const w = await startWorkout(Date.now() - 1000)
  await addSet(w.id, run.id, { distanceKm: 4.2, durationSec: 1500 })
  await finishWorkout(w.id, Date.now())

  renderHome()
  const body = await screen.findByRole('region', { name: '体重' })
  expect(await within(body).findByText('72.4 kg')).toBeInTheDocument()
  expect(within(body).getByText('BMI 23.6')).toBeInTheDocument()
  expect(within(body).getByText('目標まであと 2.4 kg')).toBeInTheDocument()
  const week = screen.getByRole('region', { name: '今週' })
  expect(await within(week).findByText('連続 1 日')).toBeInTheDocument()
  expect(await within(week).findByText('トレーニング 1 / 3 回')).toBeInTheDocument()
  expect(within(week).getByText('有酸素 4.2 / 10 km')).toBeInTheDocument()
})

test('ホームから今日の体重を記録できる', async () => {
  const user = userEvent.setup()
  renderHome()
  await user.type(await screen.findByLabelText('体重 (kg)'), '71.8')
  await user.click(screen.getByRole('button', { name: '記録' }))
  expect(await screen.findByText('71.8 kg')).toBeInTheDocument()
  expect(await latestBodyLog()).toEqual({ date: toDateKey(new Date()), weightKg: 71.8 })
})

test('記録中のワークアウトがあれば再開ボタンになる', async () => {
  await startWorkout()
  renderHome()
  expect(await screen.findByRole('button', { name: 'トレーニングを再開' })).toBeInTheDocument()
})

test('コーチからの助言は最大3件で、コーチのページへ移動できる', async () => {
  await setSetting('targetWeightKg', 60)
  await setSetting('targetDate', '2099-01-01')
  const exercise = await addExercise({ name: '腕立て', category: 'bodyweight', type: 'reps' })
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  for (let offset = 0; offset < 4; offset++) {
    const date = new Date(now)
    date.setDate(date.getDate() - offset)
    const workout = await startWorkout(date.getTime())
    for (let i = 0; i < 6; i++) await addSet(workout.id, exercise.id, { reps: 10 })
    await finishWorkout(workout.id, date.getTime() + 1000)
  }
  await setSetting('weeklyWorkoutTarget', 1)
  renderHome()
  const region = await screen.findByRole('region', { name: 'コーチから' })
  expect(within(region).getAllByRole('listitem')).toHaveLength(3)
  expect(within(region).getByRole('link', { name: 'コーチのページ' })).toHaveAttribute('href', '/coach')
})
