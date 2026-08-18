import { cn } from '../../lib/cn'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/Button'
import { Avatar } from '../ui/Avatar'
import { SearchInput } from '../ui/SearchInput'
import { CURRENT_USER } from '../../data'

/**
 * Header — 64px sticky top bar: global search on the left, utility cluster on
 * the right.
 *
 * Stitch varies the right-hand cluster per screen (bell only / bell + mail /
 * bell + mail + user). We render the full cluster everywhere so the chrome does
 * not shift between pages, and expose an `action` slot for the page-level
 * primary button that Dashboard and Jobs place up here.
 */
export function Header({ action, onMenuClick, className }) {
  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-topbar shrink-0 items-center gap-3 border-b border-outline-variant',
        'bg-surface-bright px-4 lg:px-lg',
        className,
      )}
    >
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="-ml-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low lg:hidden"
      >
        <Icon name="menu" />
      </button>

      {/* max-w uses an explicit length: the theme defines named spacing tokens
          (xs/sm/md/lg/xl) which would otherwise shadow Tailwind's max-w scale. */}
      <div className="min-w-0 max-w-144 flex-1">
        <SearchInput placeholder="Search jobs, candidates, applications..." shortcut />
      </div>

      <div className="ml-auto flex items-center gap-1">
        {action && <div className="mr-2 hidden sm:block">{action}</div>}

        <IconButton icon="notifications" label="Notifications" badge />

        {/* Wrapped rather than given `hidden sm:inline-flex`: IconButton's base
            class already sets a display, and equal-specificity display
            utilities resolve by stylesheet order, not class order. */}
        <span className="hidden sm:block">
          <IconButton icon="mail" label="Messages" badge />
        </span>

        <span className="mx-2 hidden h-8 w-px bg-outline-variant sm:block" />

        <button
          type="button"
          className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-surface-container-low"
        >
          <Avatar
            name={CURRENT_USER.name}
            src={CURRENT_USER.avatar}
            size="sm"
            tint="bg-primary text-on-primary"
          />
          <span className="hidden text-left md:block">
            <span className="block font-label-md text-label-md text-on-surface">
              {CURRENT_USER.name}
            </span>
            <span className="block font-body-sm text-[10px] text-on-surface-variant">
              {CURRENT_USER.role}
            </span>
          </span>
          <Icon name="expand_more" size={18} className="hidden text-outline md:block" />
        </button>
      </div>
    </header>
  )
}

export default Header
