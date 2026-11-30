import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SetForm from './SetForm'

test('reps: 初期値が入り、送信で値が渡る', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(<SetForm type="reps" initial={{ reps: 10, load: '赤' }} submitLabel="セット追加" onSubmit={onSubmit} />)
  expect(screen.getByLabelText('回数')).toHaveValue('10')
  await user.clear(screen.getByLabelText('回数'))
  await user.type(screen.getByLabelText('回数'), '12')
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(onSubmit).toHaveBeenCalledWith({ reps: 12, load: '赤' })
})

test('不正な値では送信されずエラーが出る', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  render(<SetForm type="reps" initial={{}} submitLabel="セット追加" onSubmit={onSubmit} />)
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(screen.getByRole('alert')).toHaveTextContent('回数は1以上の整数で入力してください')
  expect(onSubmit).not.toHaveBeenCalled()
})

test('distance: 時間は分で入力し秒で渡る', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(
    <SetForm type="distance" initial={{ distanceKm: 3, durationSec: 1200 }} submitLabel="セット追加" onSubmit={onSubmit} />,
  )
  expect(screen.getByLabelText('時間 (分)')).toHaveValue('20')
  await user.clear(screen.getByLabelText('時間 (分)'))
  await user.type(screen.getByLabelText('時間 (分)'), '25.5')
  await user.type(screen.getByLabelText('速度 (km/h・任意)'), '8')
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(onSubmit).toHaveBeenCalledWith({ distanceKm: 3, durationSec: 1530, speedKmh: 8 })
})

test('保存に失敗したらメッセージを出し入力を残す', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn().mockRejectedValue(new Error('保存できませんでした'))
  render(<SetForm type="duration" initial={{ durationSec: 60 }} submitLabel="セット追加" onSubmit={onSubmit} />)
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした')
  expect(screen.getByLabelText('時間 (秒)')).toHaveValue('60')
})
