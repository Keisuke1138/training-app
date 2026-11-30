import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LineChart from './LineChart'
import BarChart from './BarChart'
import HBarChart from './HBarChart'

const points = [{ label: '11/29', value: 2 }, { label: '11/30', value: 3 }]
const format = (value: number) => `${value} 回`

test.each([LineChart, BarChart, HBarChart])('グラフは値を表示し、選択で読み上げを更新する', async Chart => {
  const user = userEvent.setup()
  render(<Chart points={points} format={format} ariaLabel="テストグラフ" />)
  expect(screen.getByRole('img', { name: 'テストグラフ' })).toBeInTheDocument()
  expect(screen.getAllByRole('button')).toHaveLength(2)
  expect(screen.getByTestId('chart-readout')).toHaveTextContent('11/30 3 回')
  await user.click(screen.getByRole('button', { name: '11/29 2 回' }))
  expect(screen.getByTestId('chart-readout')).toHaveTextContent('11/29 2 回')
})

test('点が1つでも描画できる', () => {
  const { container } = render(<LineChart points={points.slice(0, 1)} format={format} ariaLabel="1点" />)
  expect(container.innerHTML).not.toContain('NaN')
  expect(container.querySelectorAll('circle')).toHaveLength(1)
})
