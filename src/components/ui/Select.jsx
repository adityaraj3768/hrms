import { cn } from '../../lib/cn'
import { Icon } from './Icon'

/**
 * Select / dropdown — covers "All Jobs", "All Stages", "Last 30 days" and the
 * dashboard date-range control. A native <select> keeps keyboard and mobile
 * behaviour correct; the chrome is styled to match the Stitch pill exactly.
 */
export function Select({
  value,
  onChange,
  options = [],
  icon,
  size = 'md',
  className,
  'aria-label': ariaLabel,
  ...rest
}) {
  const compact = size === 'sm'

  return (
    <div
      className={cn(
        'relative inline-flex items-center rounded-lg border border-outline-variant',
        'bg-surface-container-lowest text-on-surface transition-colors hover:bg-surface-container-low',
        'focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20',
        compact ? 'h-8' : 'h-10',
        className,
      )}
    >
      {icon && <Icon name={icon} size={18} className="pointer-events-none ml-3 text-outline" />}
      <select
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        aria-label={ariaLabel}
        className={cn(
          'h-full w-full cursor-pointer appearance-none bg-transparent',
          'font-label-md text-label-md text-on-surface focus:outline-none',
          icon ? 'pl-2' : 'pl-3',
          'pr-9',
        )}
        {...rest}
      >
        {options.map((option) => {
          const opt = typeof option === 'string' ? { value: option, label: option } : option
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          )
        })}
      </select>
      <Icon
        name="expand_more"
        size={18}
        className="pointer-events-none absolute right-2 text-outline"
      />
    </div>
  )
}

/**
 * Dropdown rendered as a button (no native select) — used where the control
 * opens a panel rather than a value list, e.g. the "Actions" menu and the
 * dashboard date range.
 */
export function DropdownButton({ icon, children, className, ...rest }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-lg border border-outline-variant',
        'bg-surface-container-lowest px-4 font-label-md text-label-md text-on-surface',
        'transition-colors hover:bg-surface-container-low',
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={18} className="text-outline" />}
      {children}
      <Icon name="expand_more" size={18} className="text-outline" />
    </button>
  )
}

export default Select
