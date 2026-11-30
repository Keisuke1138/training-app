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

test('おすすめを適用し曜日を変更して削除できる', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter><PlanPage /></MemoryRouter>)
  const card = (await screen.findByText('全身 週3回')).closest('div')!
  await user.click(within(card).getByRole('button', { name: 'このプランにする' }))
  const monday = await screen.findByLabelText('月曜のメニュー')
  await user.selectOptions(monday, '')
  await waitFor(async () => expect((await getSchedule()).some(day => day.weekday === 0)).toBe(false))
  expect(monday).toHaveValue('')
  const routine = (await screen.findByRole('heading', { name: '全身A' })).closest('div')!
  await user.click(within(routine).getByRole('button', { name: '削除' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '削除する' }))
  await waitFor(() => expect(screen.queryByRole('heading', { name: '全身A' })).not.toBeInTheDocument())
})
