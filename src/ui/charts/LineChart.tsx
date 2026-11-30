import Chart from './Chart'
import type { ChartProps } from './Chart'

export default function LineChart(props: ChartProps) {
  return <Chart {...props} kind="line" />
}
