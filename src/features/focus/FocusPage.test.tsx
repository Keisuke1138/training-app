import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ensureSeeded } from '../../db/seed'
import { listRoutines } from '../../data/routines'
import { getActiveWorkout } from '../../data/workouts'
import { resetDb } from '../../test/resetDb'
import FocusPage from './FocusPage'

vi.mock('../guide/lazy', () => ({ TrainerStageLazy: () => <div /> }))

beforeEach(async () => {
  await resetDb()
  await ensureSeeded()
})

test('部位を選び対応する種目でトレーニングを開始する', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/focus']}>
      <Routes>
        <Route path="/focus" element={<FocusPage />} />
        <Route path="/session" element={<p>記録画面</p>} />
      </Routes>
    </MemoryRouter>,
  )
  await user.click(screen.getByRole('button', { name: '背中' }))
  expect(await screen.findByText('チューブロウ')).toBeInTheDocument()
  expect(screen.getByText('バックエクステンション')).toBeInTheDocument()
  expect(screen.queryByText('腕立て伏せ')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '肩' }))
  const row = (await screen.findByText('腕立て伏せ')).parentElement!
  expect(within(row).getByText('補助')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '背中' }))
  await user.click(screen.getByRole('button', { name: 'この部位をトレーニング' }))
  await screen.findByText('記録画面')
  await waitFor(async () => {
    const routine = (await listRoutines()).find(item => item.name === '背中トレーニング')
    expect(routine).toBeDefined()
    expect((await getActiveWorkout())?.routineId).toBe(routine?.id)
  })
})
