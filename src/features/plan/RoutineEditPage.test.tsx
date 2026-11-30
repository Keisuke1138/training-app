import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { addExercise } from '../../data/exercises'
import { listRoutines } from '../../data/routines'
import { resetDb } from '../../test/resetDb'
import RoutineEditPage from './RoutineEditPage'

beforeEach(resetDb)

test('検証エラー後も入力を保持し、新しいメニューを保存する', async () => {
  await addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/plan/routines/new']}>
      <Routes>
        <Route path="/plan/routines/:id" element={<RoutineEditPage />} />
        <Route path="/plan" element={<p>保存完了</p>} />
      </Routes>
    </MemoryRouter>,
  )
  await user.selectOptions(await screen.findByLabelText('追加する種目'),
    (await screen.findByRole('option', { name: '腕立て伏せ' })).getAttribute('value')!)
  await user.click(screen.getByRole('button', { name: '種目を追加' }))
  await user.type(screen.getByLabelText('回数'), '10')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(screen.getByLabelText('回数')).toHaveValue('10')
  await user.type(screen.getByLabelText('メニュー名'), '朝の運動')
  await user.click(screen.getByRole('button', { name: '保存' }))
  await screen.findByText('保存完了')
  expect((await listRoutines())[0].name).toBe('朝の運動')
})
