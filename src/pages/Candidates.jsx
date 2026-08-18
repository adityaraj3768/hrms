import { useCallback, useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { PageHeader } from '../components/layout/PageHeader'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { StatCard, StatGrid } from '../components/ui/StatCard'
import { StatCardSkeleton } from '../components/ui/Skeleton'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { DataTable, Pagination, TableEmpty } from '../components/ui/Table'
import { StatusBadge } from '../components/ui/Badge'
import { AvatarLabel } from '../components/ui/Avatar'
import { Icon } from '../components/ui/Icon'
import { ErrorState } from '../components/ui/ErrorState'
import { useRouter } from '../lib/router-context'
import { useDebounced, useQuery } from '../lib/use-query'
import { api } from '../lib/api'
import { ALL_JOBS, ALL_STAGES, STAGE_FILTER_OPTIONS } from '../data'

const PER_PAGE = 10

export function Candidates() {
  const { navigate } = useRouter()
  const [query, setQuery] = useState('')
  const [jobLabel, setJobLabel] = useState(ALL_JOBS)
  const [stage, setStage] = useState(ALL_STAGES)
  const [selected, setSelected] = useState([])
  const [page, setPage] = useState(1)

  // One request per pause in typing rather than one per keystroke.
  const search = useDebounced(query.trim(), 350)

  /** The job filter needs real openings; the list is small enough to fetch whole. */
  const jobsQuery = useQuery(
    useCallback((signal) => api.jobs.list({ perPage: 200 }, signal), []),
    [],
  )
  const jobs = jobsQuery.data?.data ?? []
  const jobOptions = [ALL_JOBS, ...jobs.map((job) => job.title)]
  const selectedJob = jobs.find((job) => job.title === jobLabel)

  const statsQuery = useQuery(useCallback((signal) => api.dashboard({}, signal), []), [])

  const listQuery = useQuery(
    useCallback(
      (signal) =>
        api.candidates.list(
          {
            page,
            perPage: PER_PAGE,
            search: search || undefined,
            stage: stage === ALL_STAGES ? undefined : stage,
            jobId: selectedJob?.id,
          },
          signal,
        ),
      [page, search, stage, selectedJob?.id],
    ),
    [page, search, stage, selectedJob?.id],
    { keepPreviousData: true },
  )

  const rows = listQuery.data?.data ?? []
  const meta = listQuery.data?.meta

  const resetFilters = () => {
    setQuery('')
    setJobLabel(ALL_JOBS)
    setStage(ALL_STAGES)
    setPage(1)
  }

  const onFilterChange = (setter) => (value) => {
    setter(value)
    setPage(1)
    setSelected([])
  }

  const columns = [
    {
      key: 'candidate',
      header: 'Candidate',
      render: (row) => (
        <AvatarLabel
          name={row.name}
          sub={row.email}
          size="md"
          nameClassName="font-body-md text-body-md font-semibold"
          onClick={() => navigate('candidate-profile', { id: row.id })}
        />
      ),
    },
    {
      key: 'job',
      header: 'Job Applied',
      render: (row) => (
        <div>
          {/* A candidate's job comes from an association, which the list call
              does not expand. When a job filter is active we know the answer;
              otherwise the current role on their profile is what Zoho holds. */}
          <p className="font-body-md text-body-md text-on-surface">
            {selectedJob?.title ?? row.title ?? '—'}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            {selectedJob?.reference ?? row.reference}
          </p>
        </div>
      ),
    },
    { key: 'source', header: 'Source' },
    {
      key: 'stage',
      header: 'Current Stage',
      render: (row) => <StatusBadge status={row.stage} />,
    },
    {
      key: 'appliedOn',
      header: 'Applied On',
      render: (row) => (
        <div>
          <p className="whitespace-nowrap font-body-md text-body-md text-on-surface">
            {row.appliedDate ?? '—'}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{row.appliedTime}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <Icon name="location_on" size={18} className="text-outline" />
          {row.location ?? '—'}
        </span>
      ),
    },
    {
      key: 'resume',
      header: 'Resume',
      /* The resume lives on the profile, where the backend has already resolved
         which attachment is the CV — the list call does not fetch attachments. */
      render: (row) => (
        <button
          type="button"
          onClick={() => navigate('candidate-profile', { id: row.id })}
          aria-label={`Open ${row.name}'s resume`}
          className="inline-flex h-8 w-8 items-center justify-center rounded bg-primary-fixed text-primary transition-colors hover:bg-primary hover:text-on-primary"
        >
          <Icon name="description" size={18} />
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton
            icon="visibility"
            label={`View ${row.name}`}
            className="h-8 w-8"
            onClick={(event) => {
              event.stopPropagation()
              navigate('candidate-profile', { id: row.id })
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
    <AppShell>
      <PageHeader
        title="Candidates"
        description="Browse and manage all candidates in your recruitment process."
        actions={
          <>
            <Button variant="secondary" icon="download">
              Export
            </Button>
            <Button variant="primary" icon="add">
              Add Candidate
            </Button>
          </>
        }
      />

      <StatGrid columns={5}>
        {statsQuery.loading
          ? Array.from({ length: 5 }).map((_, index) => (
              <StatCardSkeleton key={index} layout="inline" />
            ))
          : (statsQuery.data?.candidateStats ?? []).map((stat) => (
              <StatCard key={stat.id} {...stat} layout="inline" uppercaseLabel />
            ))}
      </StatGrid>

      {/* Filter bar */}
      <div className="mt-lg flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="lg:flex-1">
          <SearchInput
            value={query}
            onChange={(value) => {
              setQuery(value)
              setPage(1)
            }}
            placeholder="Search by name or email..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={jobLabel}
            onChange={onFilterChange(setJobLabel)}
            options={jobOptions}
            icon="work"
            aria-label="Filter by job"
          />
          <Select
            value={stage}
            onChange={onFilterChange(setStage)}
            options={STAGE_FILTER_OPTIONS}
            icon="filter_alt"
            aria-label="Filter by stage"
          />
          <Button variant="secondary" icon="tune">
            Filters
          </Button>
        </div>
      </div>

      <Card className="mt-4 overflow-hidden">
        {listQuery.error ? (
          <ErrorState
            error={listQuery.error}
            onRetry={listQuery.refetch}
            title="Could not load candidates"
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={rows}
              getRowKey={(row) => row.id}
              loading={listQuery.loading && rows.length === 0}
              skeletonRows={PER_PAGE}
              selectable
              selectedKeys={selected}
              onSelectionChange={setSelected}
              empty={
                <TableEmpty
                  title="No candidates found"
                  description="No candidate matches your current search and filters. Try clearing them to see everyone in the pipeline."
                  action={
                    <Button variant="secondary" icon="restart_alt" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  }
                />
              }
            />

            {rows.length > 0 && (
              <Pagination
                page={page}
                /* Zoho reports whether another page exists, never a total, so
                   the pager grows as you walk rather than showing a fixed end. */
                pageCount={meta?.hasMore ? page + 1 : page}
                onPageChange={(next) => {
                  setPage(next)
                  setSelected([])
                }}
                summary={`Showing ${from} to ${to}${meta?.hasMore ? '' : ` of ${to}`} candidates`}
              />
            )}
          </>
        )}
      </Card>
    </AppShell>
  )
}

export default Candidates
