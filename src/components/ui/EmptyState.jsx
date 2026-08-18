import { cn } from '../../lib/cn'
import { Icon } from './Icon'

/**
 * EmptyState — shown when a filtered table or panel has no rows.
 *
 * The Stitch screens never render an empty state, so this is composed purely
 * from existing tokens (surface-container-high tile, on-surface-variant copy)
 * to stay inside the design system.
 */
export function EmptyState({ icon = 'inbox', title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-lg py-16 text-center',
        className,
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-high text-outline">
        <Icon name={icon} size={28} />
      </span>
      <div>
        <p className="font-headline-md text-headline-md text-on-surface">{title}</p>
        {description && (
          <p className="mt-1 max-w-96 font-body-md text-body-md text-on-surface-variant">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

export default EmptyState
