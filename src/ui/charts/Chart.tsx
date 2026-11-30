import { useState } from 'react'

export interface ChartProps {
  points: Array<{ label: string; value: number }>
  format: (value: number) => string
  ariaLabel: string
  target?: { value: number; label: string }
  // Text for the y-axis ticks; defaults to the plain number with at most one decimal.
  tickFormat?: (value: number) => string
}

const SERIES = '#34d399'
const SURFACE = '#1e293b'
const MUTED = '#94a3b8'
const GRID = '#334155'
// Above this many points a line chart draws only the line and the selected point.
const DENSE = 31

// A bar from the baseline up to `topY`, rounded (up to 4px) at the top corners only.
function barPath(x1: number, x2: number, topY: number, baseY: number): string {
  const r = Math.max(0, Math.min(4, (x2 - x1) / 2, baseY - topY))
  return `M ${x1} ${baseY} V ${topY + r} Q ${x1} ${topY} ${x1 + r} ${topY} H ${x2 - r} `
    + `Q ${x2} ${topY} ${x2} ${topY + r} V ${baseY} Z`
}

// Upper bound for a bar axis: whole-number data gets an even bound so the middle tick is whole too.
function barMax(values: number[]): number {
  const max = Math.max(...values, 0)
  if (max === 0) return 2
  return values.every(Number.isInteger) ? Math.max(2, Math.ceil(max / 2) * 2) : max
}

export default function Chart({ points, format, ariaLabel, target, tickFormat, kind }: ChartProps & {
  kind: 'line' | 'bar' | 'horizontal'
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const index = selected !== null && selected < points.length ? selected : points.length - 1
  const active = points[index]
  const horizontal = kind === 'horizontal'
  const width = 320
  const height = horizontal ? Math.max(150, points.length * 30 + 30) : 190
  const left = horizontal ? 58 : 48
  const right = horizontal ? 34 : 12
  const top = 18
  const bottom = horizontal ? 18 : 30
  const plotWidth = width - left - right
  const plotHeight = height - top - bottom
  const baseY = top + plotHeight
  const values = points.map(point => point.value).concat(target ? [target.value] : [])
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)
  const spread = maxValue - minValue || Math.max(Math.abs(maxValue), 1)
  const min = kind === 'line' ? minValue - spread * 0.1 : 0
  const max = kind === 'line' ? maxValue + spread * 0.1 : barMax(values)
  const y = (value: number) => top + (max - value) / (max - min) * plotHeight
  const x = (i: number) => left + (points.length === 1 ? plotWidth / 2 : i * plotWidth / (points.length - 1))
  const step = plotWidth / Math.max(points.length, 1)
  const row = plotHeight / Math.max(points.length, 1)
  const lastIndex = points.length - 1
  const labelIndices = new Set([0, Math.floor(lastIndex / 2), lastIndex])
  const dense = kind === 'line' && points.length > DENSE
  const tick = tickFormat ?? ((value: number) => String(Number(value.toFixed(1))))
  const select = (i: number) => () => setSelected(i)
  return (
    <div>
      <p data-testid="chart-readout" className="min-h-6 text-sm">
        {active && `${active.label} ${format(active.value)}`}
      </p>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={ariaLabel}>
        {!horizontal && [0, 0.5, 1].map(fraction => {
          const position = top + plotHeight * fraction
          return <g key={fraction}>
            <line x1={left} x2={width - right} y1={position} y2={position} stroke={GRID} />
            <text x={left - 5} y={position + 4} textAnchor="end" fill={MUTED} fontSize="11">
              {tick(max - (max - min) * fraction)}
            </text>
          </g>
        })}
        {kind === 'line' && <polyline fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round"
          points={points.map((point, i) => `${x(i)},${y(point.value)}`).join(' ')} />}
        {points.map((point, i) => {
          const cx = kind === 'bar' ? left + step * (i + 0.5) : x(i)
          const barWidth = Math.max(0, Math.min(24, step - 2))
          const rowY = top + row * i
          const barLength = point.value / max * plotWidth
          const isActive = i === index
          const anchor = kind === 'line' && i === lastIndex && i > 0 ? 'end' : 'middle'
          return <g key={`${point.label}-${i}`} role="button" tabIndex={0}
            aria-label={`${point.label} ${format(point.value)}`}
            onClick={select(i)} onMouseEnter={select(i)} onFocus={select(i)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') setSelected(i)
            }}>
            {kind === 'line' && <>
              {(!dense || isActive) && <circle cx={cx} cy={y(point.value)} r={isActive ? 5 : 4} fill={SERIES}
                stroke={SURFACE} strokeWidth="2" />}
              <rect x={cx - 12} y={top} width="24" height={plotHeight} fill="transparent" />
            </>}
            {kind === 'bar' && <>
              <path d={barPath(cx - barWidth / 2, cx + barWidth / 2, y(point.value), baseY)} fill={SERIES}
                fillOpacity={isActive ? 1 : 0.7} />
              <rect x={cx - Math.max(24, step) / 2} y={top} width={Math.max(24, step)} height={plotHeight}
                fill="transparent" />
            </>}
            {horizontal && <>
              <text x={left - 6} y={rowY + row / 2 + 4} textAnchor="end" fill={MUTED} fontSize="11">
                {point.label}
              </text>
              <rect x={left} y={rowY + 4} width={barLength} height={Math.max(0, row - 8)} rx="4" fill={SERIES}
                fillOpacity={isActive ? 1 : 0.7} />
              <text x={left + barLength + 5} y={rowY + row / 2 + 4} fill={MUTED} fontSize="11">
                {point.value}
              </text>
              <rect x={left} y={rowY} width={plotWidth} height={Math.max(24, row)} fill="transparent" />
            </>}
            {!horizontal && labelIndices.has(i) && <text x={cx} y={height - 7} textAnchor={anchor}
              fill={MUTED} fontSize="11">{point.label}</text>}
          </g>
        })}
        {target && !horizontal && <g pointerEvents="none">
          <line x1={left} x2={width - right} y1={y(target.value)} y2={y(target.value)}
            stroke={MUTED} strokeDasharray="4 4" />
          <text x={width - right} y={y(target.value) - 4} textAnchor="end" fill="#e2e8f0" fontSize="11"
            stroke={SURFACE} strokeWidth="3" paintOrder="stroke">
            {target.label}
          </text>
        </g>}
      </svg>
    </div>
  )
}
