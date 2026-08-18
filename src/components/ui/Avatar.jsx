import { cn } from '../../lib/cn'

/**
 * Avatar — initials chip, or a photo when one exists.
 *
 * Stitch tints candidate initials by person (lavender / green / amber). We keep
 * that behaviour but derive the tint deterministically from the name so the
 * same candidate is always the same colour on every screen, instead of being
 * hand-assigned per table row.
 */

const TINTS = [
  'bg-primary-fixed text-primary',
  'bg-secondary-fixed text-on-secondary-fixed-variant',
  'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  'bg-surface-container-high text-primary',
]

const SIZES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-[13px]',
  lg: 'h-12 w-12 text-[15px]',
  xl: 'h-28 w-28 text-[28px]',
}

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function tintOf(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return TINTS[hash % TINTS.length]
}

export function Avatar({ name = '', src, size = 'md', initials, tint, ring = false, className }) {
  const label = initials ?? initialsOf(name)

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'shrink-0 rounded-full object-cover',
          SIZES[size],
          ring && 'ring-4 ring-surface-container-lowest',
          className,
        )}
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold uppercase select-none',
        SIZES[size],
        tint ?? tintOf(name),
        ring && 'ring-4 ring-surface-container-lowest',
        className,
      )}
    >
      {label}
    </span>
  )
}

/** Avatar + name/sub-label pair — the recurring "person cell" in every table. */
export function AvatarLabel({
  name,
  sub,
  src,
  size = 'sm',
  onClick,
  nameClassName,
  className,
}) {
  const Wrapper = onClick ? 'button' : 'div'

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn('flex items-center gap-3 text-left', onClick && 'group', className)}
    >
      <Avatar name={name} src={src} size={size} />
      <span className="min-w-0">
        <span
          className={cn(
            'block truncate font-label-md text-label-md text-on-surface',
            onClick && 'group-hover:text-primary',
            nameClassName,
          )}
        >
          {name}
        </span>
        {sub && (
          <span className="block truncate font-body-sm text-body-sm text-on-surface-variant">
            {sub}
          </span>
        )}
      </span>
    </Wrapper>
  )
}

export default Avatar
