import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { addExercise } from '../../data/exercises'
import { getRoutine, saveRoutine } from '../../data/routines'
import { addSet, finishWorkout, startWorkout } from '../../data/workouts'
import { resetDb } from '../../test/resetDb'
import CoachPage from './CoachPage'

beforeEach(resetDb)

function renderPage() {
  return render(<MemoryRouter><CoachPage /></MemoryRouter>)
}

test('shows initial advice and copies the consultation text', async () => {
  const user = userEvent.setup()
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  renderPage()
  expect(await screen.findByText('最初の一歩')).toBeInTheDocument()
  const textarea = screen.getByRole('textbox', { name: '相談文' }) as HTMLTextAreaElement
  expect(textarea.value).toContain('【相談したいこと】')
  await user.click(screen.getByRole('button', { name: '相談文をコピー' }))
  expect(await screen.findByRole('status')).toHaveTextContent('コピーしました')
  expect(writeText).toHaveBeenCalledWith(textarea.value)
})

test.each(['rejected', 'missing'])('shows copy failure when clipboard is %s', async (mode) => {
  const user = userEvent.setup()
  const clipboard = mode === 'missing' ? undefined : { writeText: vi.fn().mockRejectedValue(new Error()) }
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true })
  renderPage()
  await user.click(await screen.findByRole('button', { name: '相談文をコピー' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('コピーできませんでした。下の文章を長押ししてコピーしてください')
})

test('adjusts the routine target and removes the advice', async () => {
  const exercise = await addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
  const routine = await saveRoutine({ name: 'メニュー', items: [{ exerciseId: exercise.id, sets: 2, reps: 10 }] })
  const today = new Date()
  // Start of the day, so the workout is never in the future whatever time the test runs.
  today.setHours(0, 0, 0, 0)
  for (const offset of [1, 0]) {
    const date = new Date(today)
    date.setDate(date.getDate() - offset)
    const workout = await startWorkout(date.getTime(), routine.id)
    await addSet(workout.id, exercise.id, { reps: 10 })
    await addSet(workout.id, exercise.id, { reps: 10 })
    await finishWorkout(workout.id, date.getTime() + 1000)
  }
  const user = userEvent.setup()
  renderPage()
  await user.click(await screen.findByRole('button', { name: '目標を12回にする' }))
  await waitFor(async () => expect((await getRoutine(routine.id))?.items[0].reps).toBe(12))
  await waitFor(() => expect(screen.queryByRole('button', { name: '目標を12回にする' })).not.toBeInTheDocument())
})
