import { cn } from '../../lib/cn'
import { Icon } from './Icon'

/**
 * SearchInput — one component for the global header search and every in-page
 * filter search ("Search by name, email, phone, skills...", "Search by title,
 * department...").
 *
 * The keyboard hint is shown on the header instance only; Stitch draws it as
 * "Ctrl + K" on two screens and "⌘K" on another. We render a single platform-
 * aware chip instead of hard-coding either.
 */

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '')

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  shortcut = false,
  className,
  inputClassName,
  ...rest
}) {
  return (
    <div className={cn('relative w-full', className)}>
      <Icon
        name="search"
        size={20}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline"
      />
      <input
        type="search"
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        placeholder={placeholder}
        className={cn(
          'h-10 w-full rounded-lg border border-outline-variant bg-surface-container-lowest',
          'pl-10 font-body-md text-body-md text-on-surface placeholder:text-outline',
          'transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
          '[&::-webkit-search-cancel-button]:appearance-none',
          // The shortcut chip only renders at sm+, so only reserve room there.
          shortcut ? 'pr-4 sm:pr-20' : 'pr-4',
          inputClassName,
        )}
        {...rest}
      />
      {shortcut && (
        <kbd
          className={cn(
            'pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block',
            'rounded border border-outline-variant bg-surface-container-low px-1.5 py-0.5',
            'font-body-sm text-[11px] text-on-surface-variant',
          )}
        >
          {isMac ? '⌘K' : 'Ctrl + K'}
        </kbd>
      )}
    </div>
  )
}

export default SearchInput
