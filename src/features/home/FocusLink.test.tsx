import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ensureSeeded } from '../../db/seed'
import { resetDb } from '../../test/resetDb'
import HomePage from './HomePage'

test('ホームに部位から選ぶリンクがある', async () => {
  await resetDb()
  await ensureSeeded()
  render(<MemoryRouter><HomePage /></MemoryRouter>)
  expect((await screen.findAllByRole('link', { name: '部位から選ぶ' })).map((link) => link.getAttribute('href')))
    .toEqual(['/focus', '/focus'])
})

