import { cn } from '../../lib/cn'
import { Card } from './Card'

/**
 * Loading states. The Stitch screens have no loading design, so these are built
 * strictly from existing tokens: surface-container-high blocks at the same
 * radius as the component they stand in for. No new colour is introduced.
 */

export function Skeleton({ className, ...rest }) {
  return <div className={cn('kt-skeleton rounded-md', className)} {...rest} />
}

/** Placeholder matching the StatCard footprint. */
export function StatCardSkeleton({ layout = 'stacked' }) {
  if (layout === 'inline') {
    return (
      <Card className="flex items-start gap-4 p-md">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-28" />
        </div>
      </Card>
    )
  }

  return (
    <Card className="flex flex-col gap-3 p-md">
      <Skeleton className="h-10 w-10 rounded-lg" />
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-7 w-16" />
      <Skeleton className="h-3 w-28" />
    </Card>
  )
}

/** Placeholder for a chart / panel body. */
export function CardSkeleton({ height = 'h-64' }) {
  return (
    <Card className="p-lg">
      <Skeleton className="h-5 w-40" />
      <Skeleton className={cn('mt-4 w-full rounded-lg', height)} />
    </Card>
  )
}

export default Skeleton
