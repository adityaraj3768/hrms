import { cn } from '../../lib/cn'
import { Icon } from './Icon'
import { Skeleton } from './Skeleton'
import { EmptyState } from './EmptyState'

/* ---------------------------------------------------------------------------
   Low-level table primitives. Every table in the app is built from these, so
   header casing, row dividers, hover and cell padding can only be defined once.
   ------------------------------------------------------------------------ */

export function Table({ className, children, ...rest }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn('w-full min-w-max border-collapse text-left', className)} {...rest}>
        {children}
      </table>
    </div>
  )
}

export function THead({ className, children, ...rest }) {
  return (
    <thead
      className={cn('border-b border-outline-variant bg-surface-container-low', className)}
      {...rest}
    >
      {children}
    </thead>
  )
}

export function TH({ className, children, ...rest }) {
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap px-4 py-3 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant',
        className,
      )}
      {...rest}
    >
      {children}
    </th>
  )
}

export function TBody({ className, children, ...rest }) {
  return (
    <tbody className={cn('divide-y divide-outline-variant', className)} {...rest}>
      {children}
    </tbody>
  )
}

export function TR({ interactive = false, className, children, ...rest }) {
  return (
    <tr
      className={cn(
        'transition-colors',
        interactive && 'cursor-pointer hover:bg-surface-container-low',
        className,
      )}
      {...rest}
    >
      {children}
    </tr>
  )
}

export function TD({ className, children, ...rest }) {
  return (
    <td className={cn('px-4 py-3 font-body-md text-body-md text-on-surface', className)} {...rest}>
      {children}
    </td>
  )
}

/** Checkbox styled to the design system — used by the Candidates table. */
export function Checkbox({ checked, indeterminate = false, onChange, label, className }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(node) => {
        if (node) node.indeterminate = indeterminate && !checked
      }}
      onChange={(event) => onChange?.(event.target.checked)}
      className={cn(
        'h-4 w-4 cursor-pointer rounded border-outline-variant text-primary',
        'focus:ring-2 focus:ring-primary/30 focus:ring-offset-0',
        className,
      )}
    />
  )
}

/* ---------------------------------------------------------------------------
   DataTable — column-config wrapper over the primitives above. Handles the
   selection column, loading skeletons and the empty state so no page has to.
   ------------------------------------------------------------------------ */

/**
 * @param {{key:string, header:string, render?:(row)=>any, className?:string,
 *          headerClassName?:string, align?:'left'|'right'|'center'}[]} columns
 */
export function DataTable({
  columns,
  rows = [],
  getRowKey = (row, index) => row.id ?? index,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  onRowClick,
  loading = false,
  skeletonRows = 5,
  empty,
  className,
}) {
  const allSelected = rows.length > 0 && selectedKeys.length === rows.length
  const someSelected = selectedKeys.length > 0 && !allSelected

  const alignClass = (align) =>
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'

  const toggleAll = (checked) =>
    onSelectionChange?.(checked ? rows.map((row, index) => getRowKey(row, index)) : [])

  const toggleOne = (key, checked) =>
    onSelectionChange?.(
      checked ? [...selectedKeys, key] : selectedKeys.filter((item) => item !== key),
    )

  if (!loading && rows.length === 0 && empty) {
    return <div className={className}>{empty}</div>
  }

  return (
    <Table className={className}>
      <THead>
        <TR>
          {selectable && (
            <TH className="w-12">
              <Checkbox
                label="Select all rows"
                checked={allSelected}
                indeterminate={someSelected}
                onChange={toggleAll}
              />
            </TH>
          )}
          {columns.map((column) => (
            <TH
              key={column.key}
              className={cn(alignClass(column.align), column.headerClassName)}
            >
              {column.header}
            </TH>
          ))}
        </TR>
      </THead>

      <TBody>
        {loading
          ? Array.from({ length: skeletonRows }).map((_, index) => (
              <TR key={`skeleton-${index}`}>
                {selectable && (
                  <TD>
                    <Skeleton className="h-4 w-4 rounded" />
                  </TD>
                )}
                {columns.map((column) => (
                  <TD key={column.key}>
                    <Skeleton className="h-4 w-24" />
                  </TD>
                ))}
              </TR>
            ))
          : rows.map((row, index) => {
              const key = getRowKey(row, index)

              return (
                <TR
                  key={key}
                  interactive={Boolean(onRowClick)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {selectable && (
                    <TD onClick={(event) => event.stopPropagation()}>
                      <Checkbox
                        label={`Select row ${index + 1}`}
                        checked={selectedKeys.includes(key)}
                        onChange={(checked) => toggleOne(key, checked)}
                      />
                    </TD>
                  )}
                  {columns.map((column) => (
                    <TD key={column.key} className={cn(alignClass(column.align), column.className)}>
                      {column.render ? column.render(row) : row[column.key]}
                    </TD>
                  ))}
                </TR>
              )
            })}
      </TBody>
    </Table>
  )
}

/** Standard "no results" panel for tables. */
export function TableEmpty({ title, description, action }) {
  return (
    <EmptyState icon="search_off" title={title} description={description} action={action} />
  )
}

/* ---------------------------------------------------------------------------
   Pagination — "Showing 1 to 10 of 1,248 candidates" + page buttons.
   ------------------------------------------------------------------------ */

function pageList(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1)
  if (current <= 3) return [1, 2, 3, '…', total]
  if (current >= total - 2) return [1, '…', total - 2, total - 1, total]
  return [1, '…', current, '…', total]
}

export function Pagination({ page = 1, pageCount = 1, summary, onPageChange, className }) {
  const go = (next) => {
    if (next >= 1 && next <= pageCount && next !== page) onPageChange?.(next)
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-t border-outline-variant px-lg py-3',
        'sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      {summary && (
        <p className="font-body-sm text-body-sm text-on-surface-variant">{summary}</p>
      )}

      <nav aria-label="Pagination" className="flex items-center gap-1">
        <PageButton
          icon="chevron_left"
          label="Previous page"
          disabled={page === 1}
          onClick={() => go(page - 1)}
        />

        {pageList(page, pageCount).map((entry, index) =>
          entry === '…' ? (
            <span
              key={`gap-${index}`}
              className="px-1 font-body-sm text-body-sm text-on-surface-variant"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              aria-current={entry === page ? 'page' : undefined}
              onClick={() => go(entry)}
              className={cn(
                'h-8 min-w-8 rounded-md px-2 font-label-md text-label-md transition-colors',
                entry === page
                  ? 'border border-primary bg-primary-fixed text-primary'
                  : 'border border-transparent text-on-surface-variant hover:bg-surface-container-low',
              )}
            >
              {entry}
            </button>
          ),
        )}

        <PageButton
          icon="chevron_right"
          label="Next page"
          disabled={page === pageCount}
          onClick={() => go(page + 1)}
        />
      </nav>
    </div>
  )
}

function PageButton({ icon, label, disabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-md border border-outline-variant',
        'text-on-surface-variant transition-colors hover:bg-surface-container-low',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
      )}
    >
      <Icon name={icon} size={18} />
    </button>
  )
}

export default DataTable
