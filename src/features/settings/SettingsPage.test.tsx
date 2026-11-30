import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { exportData } from '../../data/backup'
import { addExercise, listExercises } from '../../data/exercises'
import { getSettings, setSetting } from '../../data/settings'
import { resetDb } from '../../test/resetDb'
import SettingsPage from './SettingsPage'

beforeEach(resetDb)

test('目標を保存でき、空欄にすると未設定に戻る', async () => {
  await setSetting('targetWeightKg', 70)
  const user = userEvent.setup()
  render(<SettingsPage />)
  const target = await screen.findByLabelText('目標体重 (kg)')
  expect(target).toHaveValue('70')
  await user.clear(target)
  await user.type(screen.getByLabelText('身長 (cm)'), '175')
  await user.type(screen.getByLabelText('週のトレーニング回数'), '3')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(await screen.findByRole('status')).toHaveTextContent('保存しました')
  expect(await getSettings()).toEqual({ heightCm: 175, weeklyWorkoutTarget: 3, restTimerSec: 60 })
})

test('不正な値は保存されずエラーが出る', async () => {
  const user = userEvent.setup()
  render(<SettingsPage />)
  await user.type(await screen.findByLabelText('身長 (cm)'), '50')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('身長は100〜250 cmで入力してください')
  expect(await getSettings()).toEqual({ restTimerSec: 60 })
})

test('レストタイマーの秒数を選べる', async () => {
  const user = userEvent.setup()
  render(<SettingsPage />)
  await user.click(await screen.findByRole('button', { name: '90秒' }))
  expect(await screen.findByRole('button', { name: '90秒', pressed: true })).toBeInTheDocument()
  expect((await getSettings()).restTimerSec).toBe(90)
})

test('インポートは確認のうえでデータを置き換え、不正なファイルは拒否する', async () => {
  await addExercise({ name: '懸垂', category: 'bodyweight', type: 'reps' })
  const backup = JSON.stringify(await exportData())
  await addExercise({ name: '余分', category: 'other', type: 'reps' })
  const user = userEvent.setup()
  render(<SettingsPage />)
  const input = await screen.findByLabelText('バックアップファイル')

  await user.upload(input, new File(['壊れたファイル'], 'bad.json', { type: 'application/json' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '置き換える' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('インポートできません')
  expect(await listExercises()).toHaveLength(2)

  await user.upload(input, new File([backup], 'ok.json', { type: 'application/json' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '置き換える' }))
  expect(await screen.findByText('インポートしました')).toBeInTheDocument()
  expect((await listExercises()).map((e) => e.name)).toEqual(['懸垂'])
})
