import { act, fireEvent, render, screen } from '@testing-library/react'
import GuidedSet from './GuidedSet'

vi.mock('./lazy', () => ({ TrainerStageLazy: () => null }))
vi.mock('../../data/settings', () => ({
  getSettings: () => Promise.resolve({ restTimerSec: 60 }),
  setSetting: () => Promise.resolve(),
}))

const exercise = { id: 'e', name: '運動', category: 'other' as const, type: 'reps' as const, archived: false }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'Date'] })
})
afterEach(() => vi.useRealTimers())

test('回数を数えて完了時に保存する', async () => {
  const onSave = vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()
  render(<GuidedSet exercise={exercise} setNumber={1} target={{ exerciseId: 'e', sets: 1, reps: 2 }}
    previous={undefined} onSave={onSave} onClose={onClose} />)
  fireEvent.click(screen.getByRole('button', { name: '開始' }))
  expect(screen.getByText('準備')).toBeInTheDocument()
  await act(async () => vi.advanceTimersByTimeAsync(8300))
  expect(onSave).toHaveBeenCalledExactlyOnceWith({ reps: 2 })
  expect(onClose).toHaveBeenCalledOnce()
})

test('開始前にやめると保存せず閉じる', () => {
  const onSave = vi.fn()
  const onClose = vi.fn()
  render(<GuidedSet exercise={exercise} setNumber={1} target={undefined} previous={undefined}
    onSave={onSave} onClose={onClose} />)
  fireEvent.click(screen.getByRole('button', { name: 'やめる' }))
  expect(onClose).toHaveBeenCalledOnce()
  expect(onSave).not.toHaveBeenCalled()
})

test('一時停止中は進まず再開できる', async () => {
  const onSave = vi.fn().mockResolvedValue(undefined)
  render(<GuidedSet exercise={exercise} setNumber={1} target={{ exerciseId: 'e', sets: 1, reps: 2 }}
    previous={undefined} onSave={onSave} onClose={vi.fn()} />)
  fireEvent.click(screen.getByText('開始'))
  await act(async () => vi.advanceTimersByTimeAsync(5700))
  fireEvent.click(screen.getByText('一時停止'))
  await act(async () => vi.advanceTimersByTimeAsync(10000))
  expect(onSave).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('再開'))
  await act(async () => vi.advanceTimersByTimeAsync(2700))
  expect(onSave).toHaveBeenCalledExactlyOnceWith({ reps: 2 })
})

test.each([true, false])('途中終了の記録選択 %s', async (record) => {
  const onSave = vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()
  render(<GuidedSet exercise={exercise} setNumber={1} target={undefined} previous={undefined}
    onSave={onSave} onClose={onClose} />)
  fireEvent.click(screen.getByText('開始'))
  await act(async () => vi.advanceTimersByTimeAsync(8300))
  fireEvent.click(screen.getByText('やめる'))
  fireEvent.click(screen.getByText(record ? 'ここまでを記録' : '記録しない'))
  await act(async () => {})
  if (record) expect(onSave).toHaveBeenCalledExactlyOnceWith({ reps: 2 })
  else expect(onSave).not.toHaveBeenCalled()
  expect(onClose).toHaveBeenCalledOnce()
})

test('時間種目は目標秒数を保存する', async () => {
  const onSave = vi.fn().mockResolvedValue(undefined)
  render(<GuidedSet exercise={{ ...exercise, type: 'duration' }} setNumber={1}
    target={{ exerciseId: 'e', sets: 1, durationSec: 2 }} previous={undefined}
    onSave={onSave} onClose={vi.fn()} />)
  fireEvent.click(screen.getByText('開始'))
  await act(async () => vi.advanceTimersByTimeAsync(5100))
  expect(onSave).toHaveBeenCalledExactlyOnceWith({ durationSec: 2 })
})

test('保存失敗時はエラーを示して閉じない', async () => {
  const onClose = vi.fn()
  render(<GuidedSet exercise={exercise} setNumber={1} target={{ exerciseId: 'e', sets: 1, reps: 1 }}
    previous={undefined} onSave={vi.fn().mockRejectedValue(new Error('保存失敗'))} onClose={onClose} />)
  fireEvent.click(screen.getByText('開始'))
  await act(async () => vi.advanceTimersByTimeAsync(5700))
  expect(screen.getByRole('alert')).toHaveTextContent('保存失敗')
  expect(onClose).not.toHaveBeenCalled()
})

test('有酸素は終了後に距離と経過時間を記録する', async () => {
  const onSave = vi.fn().mockResolvedValue(undefined)
  render(<GuidedSet exercise={{ ...exercise, type: 'distance' }} setNumber={1}
    target={{ exerciseId: 'e', sets: 1, distanceKm: 3 }} previous={undefined}
    onSave={onSave} onClose={vi.fn()} />)
  fireEvent.click(screen.getByText('開始'))
  await act(async () => vi.advanceTimersByTimeAsync(5100))
  fireEvent.click(screen.getByText('終了'))
  expect(screen.getByLabelText('距離 (km)')).toHaveValue('3')
  fireEvent.click(screen.getByText('記録'))
  await act(async () => {})
  expect(onSave).toHaveBeenCalledExactlyOnceWith({ distanceKm: 3, durationSec: 2 })
})


test('shows muscles for a known pose and omits them for a custom exercise', () => {
  const props = { setNumber: 1, target: undefined, previous: undefined, onSave: vi.fn(), onClose: vi.fn() }
  const { rerender } = render(<GuidedSet {...props} exercise={{ ...exercise, poseKey: 'pushup' }} />)
  expect(screen.getByText('効く部位：胸・二の腕（補助：肩・お腹）')).toBeInTheDocument()
  rerender(<GuidedSet {...props} exercise={exercise} />)
  expect(screen.queryByText('効く部位：胸・二の腕（補助：肩・お腹）')).not.toBeInTheDocument()
})
