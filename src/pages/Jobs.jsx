import { useCallback, useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { PageHeader } from '../components/layout/PageHeader'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { StatCard, StatGrid } from '../components/ui/StatCard'
import { StatCardSkeleton } from '../components/ui/Skeleton'
import { SearchInput } from '../components/ui/SearchInput'
import { Tabs } from '../components/ui/Tabs'
import { DataTable, Pagination, TableEmpty } from '../components/ui/Table'
import { StatusBadge } from '../components/ui/Badge'
import { Icon } from '../components/ui/Icon'
import { ErrorState } from '../components/ui/ErrorState'
import { useRouter } from '../lib/router-context'
import { useDebounced, useQuery } from '../lib/use-query'
import { api } from '../lib/api'
import { JOB_TABS_FALLBACK, JOB_TAB_STATUS } from '../data'

const PER_PAGE = 10

export function Jobs() {
  const { navigate } = useRouter()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const search = useDebounced(query.trim(), 350)

  const statsQuery = useQuery(useCallback((signal) => api.dashboard({}, signal), []), [])

  const listQuery = useQuery(
    useCallback(
      (signal) =>
        api.jobs.list(
          {
            page,
            perPage: PER_PAGE,
            search: search || undefined,
            status: JOB_TAB_STATUS[tab],
          },
          signal,
        ),
      [page, search, tab],
    ),
    [page, search, tab],
    { keepPreviousData: true },
  )

  const rows = listQuery.data?.data ?? []
  const meta = listQuery.data?.meta
  const tabs = statsQuery.data?.jobTabs ?? JOB_TABS_FALLBACK

  const columns = [
    {
      key: 'title',
      header: 'Job Title',
      render: (row) => (
        <button
          type="button"
          onClick={() => navigate('job-detail', { id: row.id })}
          className="group text-left"
        >
          <p className="font-label-md text-label-md text-on-surface group-hover:text-primary">
            {row.title}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Req ID: {row.reference}
          </p>
        </button>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => row.department ?? '—',
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <Icon name="location_on" size={18} className="text-outline" />
          {row.remote ? 'Remote' : (row.location ?? '—')}
        </span>
      ),
    },
    { key: 'type', header: 'Type' },
    { key: 'applications', header: 'Applications' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton
            icon="visibility"
            label={`View ${row.title}`}
            className="h-8 w-8"
            onClick={(event) => {
              event.stopPropagation()
              navigate('job-detail', { id: row.id })
            }}
          />
          <IconButton icon="more_vert" label="More actions" className="h-8 w-8" />
        </div>
      ),
    },
  ]

  const from = (page - 1) * PER_PAGE + 1
  const to = from + rows.length - 1

  return (
    <AppShell
      headerAction={
        <Button variant="primary" icon="add">
          Create Job
        </Button>
      }
    >
      <PageHeader
        title="Jobs"
        description="Manage and track all your job openings."
        actions={
          <Button variant="secondary" icon="download">
            Export
          </Button>
        }
      />

      <StatGrid columns={4}>
        {statsQuery.loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <StatCardSkeleton key={index} layout="inline" />
            ))
          : (statsQuery.data?.jobStats ?? []).map((stat) => (
              <StatCard key={stat.id} {...stat} layout="inline" uppercaseLabel />
            ))}
      </StatGrid>

      <Card className="mt-lg overflow-hidden">
        <div className="flex flex-col gap-3 px-lg pt-2 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            tabs={tabs}
            value={tab}
            onChange={(next) => {
              setTab(next)
              setPage(1)
            }}
            bordered={false}
            className="-mx-4 px-4 lg:mx-0 lg:px-0"
          />

          <div className="flex items-center gap-3 pb-3 lg:pb-0">
            <SearchInput
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              placeholder="Search by title, department..."
              className="lg:w-72"
            />
            <Button variant="secondary" icon="tune">
              Filters
            </Button>
          </div>
        </div>

        {listQuery.error ? (
          <ErrorState
            error={listQuery.error}
            onRetry={listQuery.refetch}
            title="Could not load job openings"
            className="border-t border-outline-variant"
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={rows}
              getRowKey={(row) => row.id}
              loading={listQuery.loading && rows.length === 0}
              skeletonRows={PER_PAGE}
              className="border-t border-outline-variant"
              empty={
                <TableEmpty
                  title="No jobs found"
                  description="No job opening matches this tab and search. Try a different tab or clear the search."
                  action={
                    <Button
                      variant="secondary"
                      icon="restart_alt"
                      onClick={() => {
                        setTab('all')
                        setQuery('')
                        setPage(1)
                      }}
                    >
                      Reset view
                    </Button>
                  }
                />
              }
            />

            {rows.length > 0 && (
              <Pagination
                page={page}
                pageCount={meta?.hasMore ? page + 1 : page}
                onPageChange={setPage}
                summary={`Showing ${from} to ${to}${meta?.hasMore ? '' : ` of ${to}`} jobs`}
              />
            )}
          </>
        )}
      </Card>
    </AppShell>
  )
}

export default Jobs
