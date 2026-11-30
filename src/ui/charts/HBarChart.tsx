import Chart from './Chart'
import type { ChartProps } from './Chart'

export default function HBarChart(props: ChartProps) {
  return <Chart {...props} kind="horizontal" />
}
