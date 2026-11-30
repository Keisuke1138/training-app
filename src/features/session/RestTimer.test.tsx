import { act, render, screen } from '@testing-library/react'
import RestTimer from './RestTimer'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('startKey が 0 のときは表示しない', () => {
  render(<RestTimer seconds={60} startKey={0} />)
  expect(screen.queryByRole('timer')).not.toBeInTheDocument()
})

test('カウントダウンし、0 で休憩終了になる', () => {
  render(<RestTimer seconds={60} startKey={1} />)
  expect(screen.getByRole('timer')).toHaveTextContent('1:00')
  act(() => vi.advanceTimersByTime(15_000))
  expect(screen.getByRole('timer')).toHaveTextContent('0:45')
  act(() => vi.advanceTimersByTime(45_000))
  expect(screen.getByText('休憩終了')).toBeInTheDocument()
})

test('startKey が変わると数え直す', () => {
  const { rerender } = render(<RestTimer seconds={60} startKey={1} />)
  act(() => vi.advanceTimersByTime(30_000))
  rerender(<RestTimer seconds={60} startKey={2} />)
  expect(screen.getByRole('timer')).toHaveTextContent('1:00')
})
