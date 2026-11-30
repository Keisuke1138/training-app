import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { listRoutines, setScheduleDay } from './data/routines'
import { ensureSeeded } from './db/seed'
import { weekdayIndex } from './domain/plan'
import { resetDb } from './test/resetDb'

test('プランから開始して記録を完了する', async () => {
  await resetDb()
  await ensureSeeded()
  window.location.hash = '#/plan'
  const user = userEvent.setup()
  render(<App />)
  const card = (await screen.findByText('全身 週3回')).closest('div')!
  await user.click(within(card).getByRole('button', { name: 'このプランにする' }))
  await screen.findByRole('heading', { name: '全身A' })
  const routine = (await listRoutines()).find(value => value.name === '全身A')!
  await setScheduleDay(weekdayIndex(new Date()), routine.id)
  await user.click(screen.getByRole('link', { name: 'ホーム' }))
  await user.click(await screen.findByRole('button', { name: 'このメニューで開始' }))
  expect(await screen.findByRole('heading', { name: '腕立て伏せ' })).toBeInTheDocument()
  expect(await screen.findByText('目標 3セット × 10回')).toBeInTheDocument()
  const block = screen.getByRole('heading', { name: '腕立て伏せ' }).closest('section')!
  await user.click(within(block).getByRole('button', { name: 'セット追加' }))
  await within(block).findByText('10回')
  await user.click(screen.getByRole('button', { name: '終了' }))
  expect(await screen.findByText('おつかれさまでした')).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'ホーム' }))
  expect(await screen.findByText('今日のメニューは完了')).toBeInTheDocument()
})
