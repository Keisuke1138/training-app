import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { addExercise } from '../../data/exercises'
import { addSet, finishWorkout, listFinishedWorkouts, listSets, startWorkout } from '../../data/workouts'
import { resetDb } from '../../test/resetDb'
import HistoryPage from './HistoryPage'
import WorkoutDetailPage from './WorkoutDetailPage'

beforeEach(resetDb)

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/history/:workoutId" element={<WorkoutDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function seedWorkout() {
  const pushup = await addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
  const plank = await addExercise({ name: 'プランク', category: 'bodyweight', type: 'duration' })
  const start = new Date(2026, 10, 30, 7, 0).getTime()
  const w = await startWorkout(start)
  await addSet(w.id, pushup.id, { reps: 10 })
  await addSet(w.id, pushup.id, { reps: 8 })
  await addSet(w.id, plank.id, { durationSec: 90 })
  await finishWorkout(w.id, start + 25 * 60 * 1000)
  return w
}

test('記録がないときの表示', async () => {
  renderAt('/history')
  expect(await screen.findByText('まだ記録がありません')).toBeInTheDocument()
})

test('一覧に日付・種目数・所要時間が出て、詳細を開ける', async () => {
  await seedWorkout()
  const user = userEvent.setup()
  renderAt('/history')
  const link = await screen.findByRole('link', { name: /11\/30\(月\)/ })
  expect(link).toHaveTextContent('2種目')
  expect(link).toHaveTextContent('25:00')
  await user.click(link)
  expect(await screen.findByRole('heading', { name: 'ワークアウト詳細' })).toBeInTheDocument()
  expect(await screen.findByText('10回')).toBeInTheDocument()
  expect(screen.getByText('1:30')).toBeInTheDocument()
})

test('詳細でセットを編集できる', async () => {
  const w = await seedWorkout()
  const user = userEvent.setup()
  renderAt(`/history/${w.id}`)
  const item = (await screen.findByText('10回')).closest('li')!
  await user.click(within(item).getByRole('button', { name: '編集' }))
  await user.clear(screen.getByLabelText('回数'))
  await user.type(screen.getByLabelText('回数'), '15')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(await screen.findByText('15回')).toBeInTheDocument()
  expect((await listSets(w.id))[0].reps).toBe(15)
})

test('確認のうえでワークアウトを削除できる', async () => {
  const w = await seedWorkout()
  const user = userEvent.setup()
  renderAt(`/history/${w.id}`)
  await user.click(await screen.findByRole('button', { name: 'このワークアウトを削除' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '削除する' }))
  expect(await screen.findByText('まだ記録がありません')).toBeInTheDocument()
  expect(await listFinishedWorkouts()).toHaveLength(0)
})


test('以前の記録を上回った種目だけ自己ベスト更新に表示する', async () => {
  const pushup = await addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
  const plank = await addExercise({ name: 'プランク', category: 'bodyweight', type: 'duration' })
  const start = new Date(2026, 10, 29, 7, 0).getTime()
  const earlier = await startWorkout(start)
  await addSet(earlier.id, pushup.id, { reps: 10 })
  await finishWorkout(earlier.id, start + 1000)
  const later = await startWorkout(start + 86400000)
  await addSet(later.id, pushup.id, { reps: 12 })
  await addSet(later.id, plank.id, { durationSec: 90 })
  await finishWorkout(later.id, start + 86401000)

  const view = renderAt(`/history/${later.id}`)
  const records = await screen.findByRole('region', { name: '自己ベスト更新' })
  expect(within(records).getByText('腕立て伏せ 12回（これまで 10回）')).toBeInTheDocument()
  expect(within(records).queryByText(/プランク/)).not.toBeInTheDocument()
  view.unmount()
  renderAt(`/history/${earlier.id}`)
  await screen.findByText('10回')
  expect(screen.queryByRole('region', { name: '自己ベスト更新' })).not.toBeInTheDocument()
})
