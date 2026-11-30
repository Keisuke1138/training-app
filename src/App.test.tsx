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
  for (const name of ['プラン', '履歴', '種目', '設定', 'ホーム']) {
    await user.click(screen.getByRole('link', { name }))
    expect(await screen.findByRole('heading', { name })).toBeInTheDocument()
  }
})
