import { cn } from '../../lib/cn'

/**
 * Material Symbols Outlined glyph — the single icon primitive for the whole app.
 * Every Stitch screen uses this icon set, so no other icon source is introduced.
 *
 * @param {string}  name   Material Symbols ligature, e.g. "dashboard", "work".
 * @param {boolean} fill   Render the filled optical variant (used for active nav).
 * @param {number}  size   Font size in px. Defaults to 24, matching Stitch.
 */
export function Icon({ name, fill = false, size, className, style, ...rest }) {
  return (
    <span
      aria-hidden="true"
      className={cn('material-symbols-outlined shrink-0', className)}
      data-fill={fill ? '1' : '0'}
      style={size ? { fontSize: `${size}px`, ...style } : style}
      {...rest}
    >
      {name}
    </span>
  )
}

export default Icon
