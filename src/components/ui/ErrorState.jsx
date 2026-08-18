import { EmptyState } from './EmptyState'
import { Button } from './Button'
import { Card } from './Card'
import { Icon } from './Icon'
import { cn } from '../../lib/cn'

/**
 * What a screen shows when the backend could not answer.
 *
 * Built from the existing EmptyState so a failure looks like part of the app
 * rather than a browser error page, and always offers the retry — most
 * failures here are a backend that is not running yet or an expired Zoho
 * grant, both of which are fixed and then retried.
 */
export function ErrorState({ error, onRetry, title = 'Could not load this data', className }) {
  const code = error?.code

  const description =
    code === 'NETWORK_ERROR'
      ? 'The backend did not respond. Start it with `npm run dev` inside the backend folder, then try again.'
      : code === 'NOT_CONFIGURED'
        ? 'Zoho Recruit is not connected yet. Add your credentials to backend/.env and visit /api/auth/authorize.'
        : (error?.message ?? 'Something went wrong.')

  return (
    <EmptyState
      className={className}
      icon={code === 'NETWORK_ERROR' ? 'cloud_off' : 'error'}
      title={title}
      description={description}
      action={
        onRetry && (
          <Button variant="secondary" icon="refresh" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  )
}

/** The same panel boxed in a Card, for use inside a grid of cards. */
export function ErrorCard({ className, ...props }) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <ErrorState {...props} />
    </Card>
  )
}

/**
 * A quiet strip for facts the user should know but that do not block the page —
 * chiefly "these numbers are counted from a capped sample".
 */
export function Notice({ icon = 'info', children, className }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-lg bg-surface-container-low p-3',
        'font-body-sm text-body-sm text-on-surface-variant',
        className,
      )}
    >
      <Icon name={icon} size={18} className="mt-0.5 text-primary" />
      <span>{children}</span>
    </div>
  )
}

export default ErrorState
