import { cn } from '../../lib/cn'
import { Card } from './Card'
import { Icon } from './Icon'

/**
 * StatCard — the metric tile used on all four dashboard-style screens.
 *
 * The Stitch screens draw four near-identical variants of this tile. Rather than
 * four components, this is one component with two layouts and a token-driven
 * icon tone:
 *
 *   layout="stacked"  icon tile, then label, then value, then delta
 *                     → Dashboard, Job Detail
 *   layout="inline"   icon tile on the left, label/value/delta stacked right
 *                     → Candidates, Jobs
 *
 * The Dashboard variant reaches for raw Tailwind palette classes (bg-blue-50,
 * text-blue-600, text-green-600). Those are replaced by the equivalent M3 roles
 * already in the theme, so no colour exists outside the token set.
 */

const TONES = {
  primary: 'bg-primary-fixed text-primary',
  accent: 'bg-surface-container-high text-primary-container',
  success: 'bg-secondary-fixed text-on-secondary-fixed-variant',
  warning: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  danger: 'bg-error-container text-error',
}

function Delta({ delta }) {
  if (!delta) return null

  const negative = delta.direction === 'down'

  return (
    <p
      className={cn(
        'mt-auto flex items-center gap-1 font-body-sm text-body-sm',
        negative ? 'text-error' : 'text-secondary',
      )}
    >
      <Icon name={negative ? 'trending_down' : 'trending_up'} size={14} />
      {delta.label}
    </p>
  )
}

export function StatCard({
  label,
  value,
  icon,
  tone = 'primary',
  delta,
  caption,
  layout = 'stacked',
  uppercaseLabel = false,
  className,
}) {
  const tile = (
    <span
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
        TONES[tone] ?? TONES.primary,
      )}
    >
      <Icon name={icon} size={22} />
    </span>
  )

  const labelEl = (
    <p
      className={cn(
        'text-on-surface-variant',
        uppercaseLabel
          ? 'font-label-sm text-label-sm uppercase tracking-wider'
          : 'font-body-sm text-body-sm',
      )}
    >
      {label}
    </p>
  )

  const valueEl = (
    <p className="mt-1 font-headline-xl text-headline-xl text-on-surface">{value}</p>
  )

  const captionEl = caption ? (
    <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{caption}</p>
  ) : null

  if (layout === 'inline') {
    return (
      <Card className={cn('flex items-start gap-4 p-md', className)}>
        {tile}
        <div className="min-w-0 flex-1">
          {labelEl}
          {valueEl}
          <Delta delta={delta} />
          {captionEl}
        </div>
      </Card>
    )
  }

  return (
    <Card className={cn('flex flex-col gap-3 p-md', className)}>
      {tile}
      <div>
        {labelEl}
        {valueEl}
      </div>
      <Delta delta={delta} />
      {captionEl}
    </Card>
  )
}

/** Responsive grid the stat rows sit in — identical rhythm on every page. */
export function StatGrid({ columns = 5, className, children }) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
        columns === 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-4',
        className,
      )}
    >
      {children}
    </div>
  )
}

export default StatCard
