import { cn } from '../../lib/cn'

/**
 * Card — the single surface primitive.
 *
 * Every panel in every Stitch screen is the same recipe:
 *   bg-surface-container-lowest + border-outline-variant + rounded-xl + shadow-sm
 *
 * The source screens drift between rounded-lg and rounded-xl; we standardise on
 * rounded-xl (the majority) so panels line up across pages.
 */
export function Card({ as: Component = 'div', padded = false, className, children, ...rest }) {
  return (
    <Component
      className={cn(
        'rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm',
        padded && 'p-lg',
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  )
}

/**
 * Card header — title on the left, optional action/filter on the right.
 * Matches "Applications by Platform | Last 30 days", "Recent Applications | View All".
 */
export function CardHeader({ title, action, className, children }) {
  return (
    <div className={cn('flex items-center justify-between gap-4 px-lg pt-lg pb-md', className)}>
      <h2 className="font-headline-md text-headline-md text-on-surface">{title}</h2>
      {action}
      {children}
    </div>
  )
}

export function CardBody({ className, children, ...rest }) {
  return (
    <div className={cn('px-lg pb-lg', className)} {...rest}>
      {children}
    </div>
  )
}

/** Divider-topped footer strip — "View More Applications", "View Full Analytics". */
export function CardFooter({ className, children, ...rest }) {
  return (
    <div
      className={cn(
        'flex items-center justify-center border-t border-outline-variant px-lg py-3',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export default Card
