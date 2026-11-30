import Chart from './Chart'
import type { ChartProps } from './Chart'

export default function BarChart(props: ChartProps) {
  return <Chart {...props} kind="bar" />
}
