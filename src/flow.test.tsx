import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { ensureSeeded } from './db/seed'
import { resetDb } from './test/resetDb'

beforeEach(async () => {
  await resetDb()
  await ensureSeeded()
  window.location.hash = '#/'
})

async function logPushups(user: ReturnType<typeof userEvent.setup>, reps: string[]) {
  await user.click(await screen.findByRole('button', { name: 'メニューなしで記録' }))
  await user.click(await screen.findByRole('button', { name: '種目を追加' }))
  await user.click(await screen.findByRole('button', { name: '腕立て伏せ' }))
  for (const value of reps) {
    const field = await screen.findByLabelText('回数')
    await user.clear(field)
    await user.type(field, value)
    await user.click(screen.getByRole('button', { name: 'セット追加' }))
    await screen.findByText(`${value}回`)
  }
  await user.click(screen.getByRole('button', { name: '終了' }))
  await screen.findByRole('heading', { name: 'ワークアウト詳細' })
  expect(await screen.findByText('おつかれさまでした')).toBeInTheDocument()
}

test('記録→終了→履歴に表示→次回は前回の値が初期値になる', async () => {
  const user = userEvent.setup()
  render(<App />)

  await logPushups(user, ['10', '8'])

  await user.click(screen.getByRole('link', { name: '記録' }))
  await user.click(screen.getByRole('link', { name: '一覧' }))
  const row = await screen.findByRole('link', { name: /1種目/ })
  await user.click(row)
  expect(await screen.findByText('10回')).toBeInTheDocument()
  expect(screen.getByText('8回')).toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: 'ホーム' }))
  await user.click(await screen.findByRole('button', { name: 'メニューなしで記録' }))
  await user.click(await screen.findByRole('button', { name: '種目を追加' }))
  await user.click(await screen.findByRole('button', { name: '腕立て伏せ' }))
  const previous = await screen.findByRole('region', { name: '前回' })
  expect(within(previous).getByText('10回')).toBeInTheDocument()
  expect(within(previous).getByText('8回')).toBeInTheDocument()
  expect(await screen.findByLabelText('回数')).toHaveValue('10')
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(await screen.findByLabelText('回数')).toHaveValue('8')
})

test('セットなしで終了すると履歴に残らない', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: 'メニューなしで記録' }))
  await user.click(await screen.findByRole('button', { name: '終了' }))
  await screen.findByRole('heading', { name: 'ホーム' })
  await user.click(screen.getByRole('link', { name: '記録' }))
  await user.click(screen.getByRole('link', { name: '一覧' }))
  expect(await screen.findByText('まだ記録がありません')).toBeInTheDocument()
})
