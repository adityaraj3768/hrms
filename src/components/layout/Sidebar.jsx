import { cn } from '../../lib/cn'
import { Icon } from '../ui/Icon'
import { Avatar } from '../ui/Avatar'
import { useRouter } from '../../lib/router-context'
import { CURRENT_USER } from '../../data'

/**
 * Sidebar — 240px fixed rail on desktop, off-canvas drawer below `lg`.
 *
 * The Stitch screens disagree on how many nav items exist (3 on Dashboard /
 * Jobs / Job Detail, 4 on Candidates, 10 on Candidate Profile). This uses the
 * superset from Candidate Profile — the most complete design Stitch produced —
 * so navigation does not change shape as you move between pages.
 */

const PRIMARY_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'jobs', label: 'Jobs', icon: 'work', matches: ['jobs', 'job-detail'] },
  { id: 'candidates', label: 'Candidates', icon: 'group', matches: ['candidates', 'candidate-profile'] },
]

const SECONDARY_NAV = [
  { id: 'applications', label: 'Applications', icon: 'description' },
  { id: 'pipeline', label: 'Pipeline', icon: 'filter_alt' },
  { id: 'messages', label: 'Messages', icon: 'chat', badge: 3 },
  { id: 'analytics', label: 'Analytics', icon: 'analytics' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar_today' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

function NavItem({ item, active, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors',
        active
          ? 'border-l-4 border-primary bg-primary-fixed pl-3 font-bold text-on-primary-fixed-variant'
          : 'border-l-4 border-transparent pl-3 text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
      )}
    >
      <Icon name={item.icon} fill={active} />
      <span className="flex-1 font-label-md text-label-md">{item.label}</span>
      {item.badge && (
        <span className="rounded-full bg-error px-1.5 py-0.5 text-[10px] font-bold text-on-error">
          {item.badge}
        </span>
      )}
    </button>
  )
}

export function Sidebar({ open = false, onClose }) {
  const { route, navigate } = useRouter()

  const isActive = (item) => (item.matches ?? [item.id]).includes(route.name)

  const select = (id) => {
    navigate(id)
    onClose?.()
  }

  return (
    <>
      {/* Scrim for the mobile drawer */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={cn(
          'fixed inset-0 z-40 bg-inverse-surface/40 transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <nav
        aria-label="Main navigation"
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full w-sidebar flex-col border-r border-outline-variant bg-surface py-md',
          'transition-transform duration-200 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-3 px-lg pb-xl">
          <Icon name="groups" fill size={30} className="text-primary" />
          <span className="font-headline-md text-headline-md font-bold text-primary">
            HR Recruiter
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="ml-auto text-on-surface-variant lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-md scrollbar-hide">
          {PRIMARY_NAV.map((item) => (
            <NavItem key={item.id} item={item} active={isActive(item)} onSelect={select} />
          ))}

          <div className="mb-2 mt-4 px-4 text-xs font-semibold uppercase tracking-wider text-outline">
            Other
          </div>

          {SECONDARY_NAV.map((item) => (
            <NavItem key={item.id} item={item} active={isActive(item)} onSelect={select} />
          ))}
        </div>

        <div className="mt-auto border-t border-outline-variant px-md pt-4">
          <button
            type="button"
            className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-left transition-colors hover:bg-surface-container-low"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Avatar name={CURRENT_USER.name} size="sm" tint="bg-primary text-on-primary" />
              <span className="min-w-0">
                <span className="block truncate font-label-md text-label-md text-on-surface">
                  {CURRENT_USER.name}
                </span>
                <span className="block truncate font-body-sm text-[10px] text-on-surface-variant">
                  {CURRENT_USER.email}
                </span>
              </span>
            </span>
            <Icon name="expand_more" size={20} className="text-outline" />
          </button>
        </div>
      </nav>
    </>
  )
}

export default Sidebar
