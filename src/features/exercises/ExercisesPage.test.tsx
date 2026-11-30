import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ensureSeeded } from '../../db/seed'
import { resetDb } from '../../test/resetDb'
import ExercisesPage from './ExercisesPage'

beforeEach(async () => {
  await resetDb()
  await ensureSeeded()
})

test('種目を追加でき、空の名前はエラーになる', async () => {
  const user = userEvent.setup()
  render(<ExercisesPage />)
  await screen.findByText('腕立て伏せ')
  await user.click(screen.getByRole('button', { name: '種目を追加' }))
  await user.click(screen.getByRole('button', { name: '追加' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('種目名を入力してください')
  await user.type(screen.getByLabelText('種目名'), '懸垂')
  await user.selectOptions(screen.getByLabelText('カテゴリ'), 'bodyweight')
  await user.selectOptions(screen.getByLabelText('記録タイプ'), 'reps')
  await user.click(screen.getByRole('button', { name: '追加' }))
  expect(await screen.findByText('懸垂')).toBeInTheDocument()
})

test('アーカイブすると「アーカイブ済み」に移り、復元できる', async () => {
  const user = userEvent.setup()
  render(<ExercisesPage />)
  const row = (await screen.findByText('プランク')).closest('li')!
  await user.click(within(row).getByRole('button', { name: 'アーカイブ' }))
  const archived = await screen.findByRole('region', { name: 'アーカイブ済み' })
  expect(within(archived).getByText('プランク')).toBeInTheDocument()
  await user.click(within(archived).getByRole('button', { name: '復元' }))
  await waitFor(() => {
    expect(screen.queryByRole('region', { name: 'アーカイブ済み' })).not.toBeInTheDocument()
  })
})


test('shows the muscles under a known exercise', async () => {
  render(<ExercisesPage />)
  const row = (await screen.findByText('腕立て伏せ')).closest('li')!
  expect(within(row).getByText('効く部位：胸・二の腕（補助：肩・お腹）')).toBeInTheDocument()
})
