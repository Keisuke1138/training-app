import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { resetDb } from './test/resetDb'

beforeEach(async () => {
  await resetDb()
  window.location.hash = '#/'
})

test('タブで5つの画面を行き来できる', async () => {
  const user = userEvent.setup()
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'ホーム' })).toBeInTheDocument()
  for (const name of ['プラン', '記録', '種目', '設定', 'ホーム']) {
    await user.click(screen.getByRole('link', { name }))
    expect(await screen.findByRole('heading', { name })).toBeInTheDocument()
  }
})

test('記録タブからグラフを開き、一覧へ移動できる', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('link', { name: '記録' }))
  expect(await screen.findByRole('heading', { name: '記録' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'グラフ' })).toHaveAttribute('aria-current', 'page')
  await user.click(screen.getByRole('link', { name: '一覧' }))
  expect(await screen.findByRole('heading', { name: '履歴' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '一覧' })).toHaveAttribute('aria-current', 'page')
})
