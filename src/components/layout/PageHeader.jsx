import { cn } from '../../lib/cn'
import { Icon } from '../ui/Icon'
import { useRouter } from '../../lib/router-context'

/**
 * PageHeader — title block at the top of every page.
 *
 * One structure covers all five screens:
 *   [breadcrumb] → title (+ inline status / star) → meta row → actions
 *
 * Dashboard uses title + description, Candidates/Jobs add actions, Job Detail
 * and Candidate Profile add a breadcrumb, a status pill and a meta row.
 */
export function PageHeader({
  breadcrumb,
  title,
  titleAdornment,
  description,
  meta,
  actions,
  className,
}) {
  return (
    <div className={cn('mb-lg', className)}>
      {breadcrumb && <Breadcrumb items={breadcrumb} className="mb-2" />}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline-xl text-headline-xl text-on-surface">{title}</h1>
            {titleAdornment}
          </div>

          {description && (
            <p className="mt-1 font-body-md text-body-md text-on-surface-variant">{description}</p>
          )}

          {meta && (
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">{meta}</div>
          )}
        </div>

        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </div>
  )
}

/** Meta item — icon + text pair used under the Job Detail / Candidate titles. */
export function MetaItem({ icon, children }) {
  return (
    <span className="flex items-center gap-1.5 font-body-md text-body-md text-on-surface-variant">
      <Icon name={icon} size={18} className="text-outline" />
      {children}
    </span>
  )
}

/** Sub-meta row — the muted "Job ID • Created on • Posted on" line. */
export function MetaLine({ items = [], className }) {
  return (
    <div
      className={cn(
        'mt-2 flex flex-wrap items-center gap-x-2 font-body-sm text-body-sm text-outline',
        className,
      )}
    >
      {items.map((item, index) => (
        <span key={item} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden="true">•</span>}
          {item}
        </span>
      ))}
    </div>
  )
}

export function Breadcrumb({ items = [], className }) {
  const { navigate } = useRouter()

  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center gap-1', className)}>
      {items.map((item, index) => {
        const last = index === items.length - 1

        return (
          <span key={item.label} className="flex items-center gap-1">
            {index > 0 && <Icon name="chevron_right" size={18} className="text-outline" />}
            {last || !item.to ? (
              <span className="font-body-md text-body-md text-on-surface">{item.label}</span>
            ) : (
              <button
                type="button"
                onClick={() => navigate(item.to, item.params)}
                className="font-body-md text-body-md text-on-surface-variant transition-colors hover:text-primary"
              >
                {item.label}
              </button>
            )}
          </span>
        )
      })}
    </nav>
  )
}

export default PageHeader
