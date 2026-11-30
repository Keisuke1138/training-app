import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ensureSeeded } from '../../db/seed'
import { getSchedule } from '../../data/routines'
import { resetDb } from '../../test/resetDb'
import PlanPage from './PlanPage'

beforeEach(async () => {
  await resetDb()
  await ensureSeeded()
})

test('毎日プランの重点を選んで一週間に適用する', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><PlanPage /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: '下半身重視' }))
  const saturday = screen.getAllByText('土曜').find(element => element.closest('li'))!.closest('li')!
  expect(within(saturday).getByText('下半身(仕上げ)')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'この毎日プランにする' }))
  await waitFor(async () => expect(await getSchedule()).toHaveLength(7))
})
