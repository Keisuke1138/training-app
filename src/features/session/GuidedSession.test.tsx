import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { addExercise } from '../../data/exercises'
import { startWorkout } from '../../data/workouts'
import { resetDb } from '../../test/resetDb'
import SessionPage from './SessionPage'

vi.mock('../guide/lazy', () => ({ TrainerStageLazy: () => null }))

beforeEach(resetDb)

test('種目からお手本を開ける', async () => {
  const user = userEvent.setup()
  await addExercise({ name: '運動', category: 'other', type: 'reps' })
  await startWorkout()
  render(<MemoryRouter><SessionPage /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: '種目を追加' }))
  await user.click(await screen.findByRole('button', { name: '運動' }))
  await user.click(await screen.findByRole('button', { name: 'お手本と一緒に' }))
  expect(screen.getByRole('dialog', { name: 'お手本' })).toBeInTheDocument()
})
