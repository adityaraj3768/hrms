import { cn } from '../../lib/cn'
import { Icon } from './Icon'

/**
 * The one button in the system.
 *
 * Variants are taken directly from the Stitch screens:
 *  - primary   → "Create Job", "Add Candidate", "Actions"
 *  - secondary → "Export", "Edit Job", "Pause Job", "Send Message", "Filters"
 *  - danger    → "Close Job"
 *  - ghost     → header icon buttons, "View All", inline text actions
 *
 * Stitch renders the primary button as `bg-primary` on Candidates/Jobs and
 * `bg-primary-container` on the Dashboard. Both hover into the other. We
 * standardise on `bg-primary-container` → `hover:bg-primary`, which is the
 * darker-on-hover direction and keeps the resting fill identical to the
 * indigo shown in every screenshot.
 */

const VARIANTS = {
  primary:
    'bg-primary-container text-on-primary hover:bg-primary shadow-sm border border-transparent',
  secondary:
    'bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low shadow-sm',
  danger:
    'bg-surface-container-lowest text-error border border-error-container hover:bg-error-container shadow-sm',
  ghost:
    'bg-transparent text-on-surface-variant border border-transparent hover:bg-surface-container-low hover:text-on-surface',
  link: 'bg-transparent text-primary border border-transparent hover:underline p-0 h-auto',
}

const SIZES = {
  sm: 'h-8 px-3 gap-1.5',
  md: 'h-10 px-4 gap-2',
  icon: 'h-10 w-10 justify-center p-0',
}

export function Button({
  as: Component = 'button',
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  iconFill = false,
  className,
  children,
  type = 'button',
  ...rest
}) {
  const isLink = variant === 'link'

  return (
    <Component
      type={Component === 'button' ? type : undefined}
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-lg font-label-md text-label-md transition-colors',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        !isLink && SIZES[size],
        isLink && 'gap-1',
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={18} fill={iconFill} />}
      {children}
      {iconRight && <Icon name={iconRight} size={18} />}
    </Component>
  )
}

/** Square icon-only button — used for the bell / mail / overflow controls. */
export function IconButton({ icon, label, badge = false, className, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        'relative inline-flex h-10 w-10 items-center justify-center rounded-lg',
        'text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface',
        className,
      )}
      {...rest}
    >
      <Icon name={icon} size={22} />
      {badge && (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-error ring-2 ring-surface-bright" />
      )}
    </button>
  )
}

export default Button
