import { render, screen } from '@testing-library/react'
import App from './App'

test('ホームが表示される', async () => {
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'ホーム' })).toBeInTheDocument()
})
