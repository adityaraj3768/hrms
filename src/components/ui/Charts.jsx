import { useId } from 'react'
import { cn } from '../../lib/cn'
import { SERIES_COLORS, SERIES_FALLBACK } from '../../lib/tokens'

/**
 * Charts.
 *
 * "Applications by Platform" appears on three screens (Dashboard, Job Detail,
 * Candidate Profile) with the same donut + legend. That is one DonutChart here.
 *
 * Series colours come from the theme, matching the legend swatches drawn by
 * Stitch: LinkedIn indigo, Naukri green, Indeed amber, Company Website lavender.
 */

const EMPTY_TRACK = 'var(--color-surface-container-high)'

/**
 * Donut chart with a centred total. Rendered as stroked SVG arcs so segments
 * stay crisp at any size and animate cleanly.
 *
 * @param {{label:string, value:number}[]} data
 */
export function DonutChart({ data = [], total, size = 200, thickness = 22, centerLabel = 'Total' }) {
  const sum = total ?? data.reduce((acc, item) => acc + item.value, 0)
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius

  let offset = 0

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="presentation">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={EMPTY_TRACK}
          strokeWidth={thickness}
        />

        {sum > 0 &&
          data.map((item) => {
            const fraction = item.value / sum
            const dash = fraction * circumference
            const element = (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={SERIES_COLORS[item.label] ?? SERIES_FALLBACK}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            )
            offset += dash
            return element
          })}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-headline-lg text-headline-lg text-on-surface">
          {sum.toLocaleString()}
        </span>
        <span className="font-body-sm text-body-sm text-on-surface-variant">{centerLabel}</span>
      </div>
    </div>
  )
}

/**
 * Legend rows beside the donut — swatch, label, value, percentage.
 *
 * `precision` exists because Stitch rounds to whole percentages on the
 * Dashboard (43%) but to one decimal on Job Detail (44.1%).
 */
export function ChartLegend({ data = [], total, precision = 1, className }) {
  const sum = total ?? data.reduce((acc, item) => acc + item.value, 0)

  return (
    <ul className={cn('flex min-w-0 flex-1 flex-col justify-center gap-3', className)}>
      {data.map((item) => (
        <li key={item.label} className="flex items-center gap-3">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: SERIES_COLORS[item.label] ?? SERIES_FALLBACK }}
          />
          <span className="min-w-0 flex-1 truncate font-body-md text-body-md text-on-surface">
            {item.label}
          </span>
          <span className="font-label-md text-label-md text-on-surface">{item.value}</span>
          <span className="w-12 text-right font-body-sm text-body-sm text-on-surface-variant">
            {sum > 0 ? `${((item.value / sum) * 100).toFixed(precision)}%` : '0%'}
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Smooth area chart for "Applications Trend".
 *
 * The Stitch source draws this with a chain of SVG `T` commands on a 100×50
 * viewBox plus `preserveAspectRatio="none"`, which makes the curve overshoot
 * the box and render as clipped vertical spikes in the screenshot. This
 * implementation keeps the same visual language — indigo stroke, fading indigo
 * fill, light gridlines — with a monotone cubic fit that stays inside the plot.
 *
 * @param {{x:string, y:number}[]} data
 */
export function AreaChart({ data = [], height = 220, className }) {
  const gradientId = useId()
  const width = 600
  const padding = { top: 12, right: 8, bottom: 24, left: 32 }

  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom

  const maxY = Math.max(...data.map((point) => point.y), 1)
  const ceiling = Math.ceil(maxY / 20) * 20 || 20

  const points = data.map((point, index) => ({
    x: padding.left + (index / Math.max(data.length - 1, 1)) * plotWidth,
    y: padding.top + plotHeight - (point.y / ceiling) * plotHeight,
  }))

  // Monotone-ish cubic: control points at the horizontal midpoint between
  // neighbours. Cannot overshoot the way the source `T` chain does.
  const line = points.reduce((path, point, index) => {
    if (index === 0) return `M${point.x},${point.y}`
    const prev = points[index - 1]
    const cx = (prev.x + point.x) / 2
    return `${path} C${cx},${prev.y} ${cx},${point.y} ${point.x},${point.y}`
  }, '')

  const area = points.length
    ? `${line} L${points[points.length - 1].x},${padding.top + plotHeight} L${points[0].x},${
        padding.top + plotHeight
      } Z`
    : ''

  const ticks = [0, ceiling / 4, ceiling / 2, (ceiling * 3) / 4, ceiling]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn('w-full', className)}
      style={{ height }}
      role="img"
      aria-label="Applications trend over the selected period"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--color-primary-container)" stopOpacity="0.24" />
          <stop offset="100%" stopColor="var(--color-primary-container)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {ticks.map((tick) => {
        const y = padding.top + plotHeight - (tick / ceiling) * plotHeight
        return (
          <g key={tick}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
              stroke="var(--color-outline-variant)"
              strokeWidth="1"
              strokeOpacity="0.5"
            />
            <text
              x={padding.left - 8}
              y={y + 4}
              textAnchor="end"
              fill="var(--color-outline)"
              fontSize="10"
              fontFamily="Inter, sans-serif"
            >
              {tick}
            </text>
          </g>
        )
      })}

      {area && <path d={area} fill={`url(#${gradientId})`} />}
      {line && (
        <path
          d={line}
          fill="none"
          stroke="var(--color-primary-container)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {data.map((point, index) =>
        point.x ? (
          <text
            key={point.x}
            x={points[index].x}
            y={height - 6}
            textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
            fill="var(--color-outline)"
            fontSize="10"
            fontFamily="Inter, sans-serif"
          >
            {point.x}
          </text>
        ) : null,
      )}
    </svg>
  )
}

/**
 * Horizontal funnel bar used by the Dashboard "Candidate Pipeline" panel —
 * a coloured rule under each stage with its share of total applications.
 */
export function PipelineBar({ tone = 'primary', className }) {
  const color = {
    primary: 'bg-primary-container',
    success: 'bg-secondary-fixed-dim',
    accent: 'bg-primary-fixed-dim',
    danger: 'bg-error',
  }[tone]

  return <span className={cn('block h-1 w-full rounded-full', color, className)} />
}
