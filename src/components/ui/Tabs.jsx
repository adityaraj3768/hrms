import { cn } from '../../lib/cn'
import { Badge } from './Badge'

/**
 * Tabs — underlined tab strip.
 *
 * Three screens draw this pattern with slightly different padding (Jobs uses a
 * bare row, Job Detail a bordered row, Candidate Profile an inset row). This is
 * one component with a `bordered` flag; the active treatment (primary text +
 * 2px primary underline) is identical to all three.
 *
 * @param {{id:string,label:string,count?:number,tone?:string}[]} tabs
 */
export function Tabs({ tabs, value, onChange, bordered = true, className, tabClassName }) {
  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 overflow-x-auto scrollbar-hide',
        bordered && 'border-b border-outline-variant',
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.id === value

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(tab.id)}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3',
              'font-label-md text-label-md transition-colors',
              active
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface',
              tabClassName,
            )}
          >
            {tab.label}
            {tab.count != null && (
              <Badge tone={active ? 'accent' : 'neutral'} size="sm">
                {tab.count}
              </Badge>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default Tabs
