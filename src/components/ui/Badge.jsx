import { cn } from '../../lib/cn'
import { STATUS_TONES } from '../../lib/tokens'

/**
 * Badges & status indicators — one component, used everywhere.
 *
 * Tones map 1:1 onto the Material-3 container roles in the Stitch theme, so a
 * status never picks up an ad-hoc colour:
 *
 *   primary   lavender  → Applied (table chips)
 *   accent    violet    → Interview
 *   success   green     → Shortlisted / Active / Offered / Hired
 *   warning   amber     → Draft / On Hold
 *   danger    red       → Rejected / Closed
 *   neutral   grey-blue → counts, "All Jobs", inactive tab pills
 */

const TONES = {
  primary: 'bg-surface-container-high text-primary',
  accent: 'bg-primary-fixed text-primary',
  success: 'bg-secondary-container text-on-secondary-container',
  warning: 'bg-tertiary-fixed text-tertiary',
  danger: 'bg-error-container text-error',
  neutral: 'bg-surface-container-high text-on-surface-variant',
}

/** Outlined pill used for the large status next to a page title. */
const OUTLINE_TONES = {
  primary: 'border-primary-fixed-dim',
  accent: 'border-primary-fixed-dim',
  success: 'border-secondary-fixed',
  warning: 'border-tertiary-fixed-dim',
  danger: 'border-error-container',
  neutral: 'border-outline-variant',
}

const SIZES = {
  sm: 'px-2 py-0.5 text-[10px] leading-4',
  md: 'px-2 py-1 font-label-sm text-label-sm',
  lg: 'px-3 py-1 font-label-sm text-label-sm',
}

export function Badge({
  tone = 'neutral',
  size = 'md',
  outline = false,
  className,
  children,
  ...rest
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap',
        TONES[tone],
        SIZES[size],
        outline && `border ${OUTLINE_TONES[tone]}`,
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  )
}

/**
 * Status indicator. Always resolves colour through STATUS_TONES so the same
 * status reads identically on the Candidates table, the Job Detail header and
 * the Candidate Profile applications list.
 */
export function StatusBadge({ status, size = 'md', outline = false, className, ...rest }) {
  return (
    <Badge
      tone={STATUS_TONES[status] ?? 'neutral'}
      size={size}
      outline={outline}
      className={className}
      {...rest}
    >
      {status}
    </Badge>
  )
}

/** Small dot + label, used for the secondary "Active" column on Candidate Profile. */
export function StatusDot({ status, className }) {
  const tone = STATUS_TONES[status] ?? 'neutral'
  const dot = {
    primary: 'bg-primary',
    accent: 'bg-primary-container',
    success: 'bg-secondary',
    warning: 'bg-tertiary-fixed-dim',
    danger: 'bg-error',
    neutral: 'bg-outline',
  }[tone]

  return (
    <span className={cn('inline-flex items-center gap-2 font-body-sm text-body-sm', className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />
      {status}
    </span>
  )
}

export default Badge
