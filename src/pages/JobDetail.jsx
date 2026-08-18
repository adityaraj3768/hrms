import { useCallback, useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { PageHeader, MetaItem, MetaLine } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Card, CardHeader, CardBody, CardFooter } from '../components/ui/Card'
import { StatCard, StatGrid } from '../components/ui/StatCard'
import { StatCardSkeleton, Skeleton } from '../components/ui/Skeleton'
import { StatusBadge } from '../components/ui/Badge'
import { DonutChart, ChartLegend } from '../components/ui/Charts'
import { Tabs } from '../components/ui/Tabs'
import { DataTable, Pagination, Table, THead, TBody, TR, TH, TD } from '../components/ui/Table'
import { AvatarLabel } from '../components/ui/Avatar'
import { Icon } from '../components/ui/Icon'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState, Notice } from '../components/ui/ErrorState'
import { SERIES_COLORS, SERIES_FALLBACK } from '../lib/tokens'
import { useRouter } from '../lib/router-context'
import { useQuery } from '../lib/use-query'
import { api } from '../lib/api'
import { JOB_DETAIL_TABS } from '../data'

const STAGE_TILE = {
  primary: 'bg-primary-fixed text-primary',
  success: 'bg-secondary-container text-on-secondary-container',
  warning: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  danger: 'bg-error-container text-error',
}

const STAGE_LABEL = {
  primary: 'text-primary',
  success: 'text-on-secondary-container',
  warning: 'text-tertiary',
  danger: 'text-error',
}

function PipelineFunnel({ stages }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
      {stages.map((item, index) => (
        <div key={item.stage} className="flex shrink-0 items-center gap-2">
          <div className="text-center">
            <p className={`font-label-md text-label-md ${STAGE_LABEL[item.tone]}`}>{item.stage}</p>
            <div
              className={`mt-2 flex h-16 w-24 items-center justify-center rounded-lg font-headline-lg text-headline-lg ${
                STAGE_TILE[item.tone]
              }`}
            >
              {item.count}
            </div>
            <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{item.share}</p>
          </div>

          {index < stages.length - 1 && (
            <Icon name="arrow_forward" size={20} className="mt-6 text-outline" />
          )}
        </div>
      ))}
    </div>
  )
}

/** The Candidates tab — the association list, paged straight from the API. */
function JobCandidates({ jobId }) {
  const { navigate } = useRouter()
  const [page, setPage] = useState(1)

  const { data, loading, error, refetch } = useQuery(
    useCallback((signal) => api.jobs.candidates(jobId, { page, perPage: 10 }, signal), [jobId, page]),
    [jobId, page],
    { keepPreviousData: true },
  )

  if (error) {
    return <ErrorState error={error} onRetry={refetch} title="Could not load candidates" />
  }

  const rows = data?.data ?? []
  const from = (page - 1) * 10 + 1

  return (
    <>
      <DataTable
        loading={loading && rows.length === 0}
        rows={rows}
        getRowKey={(row) => row.id}
        onRowClick={(row) => navigate('candidate-profile', { id: row.id })}
        empty={
          <EmptyState
            icon="group_off"
            title="No candidates associated yet"
            description="Nobody has been linked to this job opening in Zoho Recruit."
          />
        }
        columns={[
          {
            key: 'candidate',
            header: 'Candidate',
            render: (row) => <AvatarLabel name={row.name} sub={row.email} size="sm" />,
          },
          { key: 'source', header: 'Source' },
          { key: 'appliedDate', header: 'Applied On' },
          {
            key: 'stage',
            header: 'Current Stage',
            render: (row) => <StatusBadge status={row.stage} />,
          },
          { key: 'location', header: 'Location', render: (row) => row.location ?? '—' },
        ]}
      />

      {rows.length > 0 && (
        <Pagination
          page={page}
          pageCount={data?.meta?.hasMore ? page + 1 : page}
          onPageChange={setPage}
          summary={`Showing ${from} to ${from + rows.length - 1} candidates`}
        />
      )}
    </>
  )
}

export function JobDetail() {
  const { route, navigate } = useRouter()
  const jobId = route.params.id
  const [tab, setTab] = useState('overview')

  const { data: job, loading, error, refetch } = useQuery(
    useCallback((signal) => api.jobs.get(jobId, signal), [jobId]),
    [jobId],
    { enabled: Boolean(jobId) },
  )

  // Reached by typing #/job-detail with no record: there is nothing to load.
  if (!jobId) {
    return (
      <AppShell>
        <EmptyState
          icon="work_off"
          title="No job selected"
          description="Open a job from the Jobs list to see its pipeline, sources and applications."
          action={
            <Button variant="primary" icon="work" onClick={() => navigate('jobs')}>
              Browse jobs
            </Button>
          }
        />
      </AppShell>
    )
  }

  if (error) {
    return (
      <AppShell>
        <PageHeader breadcrumb={[{ label: 'Jobs', to: 'jobs' }, { label: 'Job' }]} title="Job" />
        <Card>
          <ErrorState error={error} onRetry={refetch} title="Could not load this job" />
        </Card>
      </AppShell>
    )
  }

  if (loading || !job) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-96" />
          <StatGrid columns={5} className="pt-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <StatCardSkeleton key={index} layout="stacked" />
            ))}
          </StatGrid>
        </div>
      </AppShell>
    )
  }

  const platformTotal = job.platforms.reduce((sum, item) => sum + item.value, 0)

  const tabs = JOB_DETAIL_TABS.map((entry) =>
    entry.id === 'candidates' ? { ...entry, count: job.applications } : entry,
  )

  const applicationColumns = [
    {
      key: 'candidate',
      header: 'Candidate',
      render: (row) => (
        <AvatarLabel
          name={row.name}
          sub={row.email}
          size="sm"
          onClick={() => navigate('candidate-profile', { id: row.id })}
        />
      ),
    },
    { key: 'platform', header: 'Platform' },
    { key: 'appliedOn', header: 'Applied On' },
    {
      key: 'stage',
      header: 'Current Stage',
      render: (row) => <StatusBadge status={row.stage} />,
    },
    {
      key: 'resume',
      header: 'Resume',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={() => navigate('candidate-profile', { id: row.id })}
          aria-label={`Open ${row.name}'s profile`}
          className="inline-flex h-8 w-8 items-center justify-center rounded bg-primary-fixed text-primary transition-colors hover:bg-primary hover:text-on-primary"
        >
          <Icon name="description" size={18} />
        </button>
      ),
    },
  ]

  return (
    <AppShell>
      <PageHeader
        breadcrumb={[{ label: 'Jobs', to: 'jobs' }, { label: job.title }]}
        title={job.title}
        titleAdornment={<StatusBadge status={job.status} size="lg" outline />}
        meta={
          <>
            {job.department && <MetaItem icon="apartment">{job.department}</MetaItem>}
            {job.location && <MetaItem icon="location_on">{job.location}</MetaItem>}
            <MetaItem icon="work">{job.type}</MetaItem>
            {job.experience && <MetaItem icon="person">{job.experience}</MetaItem>}
          </>
        }
        actions={
          <>
            <Button variant="secondary" icon="edit">
              Edit Job
            </Button>
            <Button variant="secondary" icon="pause_circle">
              Pause Job
            </Button>
            <Button variant="danger" icon="cancel">
              Close Job
            </Button>
          </>
        }
      />

      <MetaLine
        className="-mt-4 mb-lg"
        items={[
          `Job ID: ${job.reference}`,
          job.createdOn && `Created on ${job.createdOn}`,
          job.postedOn && `Posted on ${job.postedOn}`,
        ].filter(Boolean)}
      />

      <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-lg" />

      {tab === 'candidates' ? (
        <Card className="overflow-hidden">
          <JobCandidates jobId={jobId} />
        </Card>
      ) : tab !== 'overview' ? (
        <Card>
          <EmptyState
            icon="construction"
            title={`${tabs.find((item) => item.id === tab)?.label} is not designed yet`}
            description="The Stitch project only specifies the Overview tab for this screen. This placeholder uses the shared empty state so the tab stays navigable."
            action={
              <Button variant="secondary" onClick={() => setTab('overview')}>
                Back to Overview
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <StatGrid columns={5}>
            {job.stats.map((stat) => (
              <StatCard key={stat.id} {...stat} layout="stacked" />
            ))}
          </StatGrid>

          {job.truncated && (
            <Notice className="mt-4">
              This job has more applicants than the backend samples in one pass. The figures below
              cover the most recent batch.
            </Notice>
          )}

          <div className="mt-lg grid grid-cols-1 gap-4 xl:grid-cols-2">
            {/* Applications by Platform */}
            <Card>
              <CardHeader title="Applications by Platform" />
              <CardBody className="flex flex-col items-center gap-8 sm:flex-row">
                <DonutChart data={job.platforms} size={200} thickness={26} />
                <ChartLegend data={job.platforms} total={platformTotal} />
              </CardBody>
            </Card>

            {/* Candidate Pipeline */}
            <Card>
              <CardHeader
                title="Candidate Pipeline"
                action={
                  <Button
                    variant="link"
                    iconRight="arrow_forward"
                    onClick={() => setTab('candidates')}
                  >
                    View Pipeline
                  </Button>
                }
              />
              <CardBody>
                <PipelineFunnel stages={job.pipeline} />

                <div className="mt-6 flex items-start gap-2 rounded-lg bg-surface-container-low p-4">
                  <Icon name="info" size={18} className="mt-0.5 text-primary" />
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {job.pipelineNote}
                  </p>
                </div>
              </CardBody>
            </Card>

            {/* Recent Applications */}
            <Card className="overflow-hidden">
              <CardHeader
                title="Recent Applications"
                action={
                  <Button
                    variant="link"
                    iconRight="arrow_forward"
                    onClick={() => setTab('candidates')}
                  >
                    View All Candidates
                  </Button>
                }
              />
              <DataTable
                columns={applicationColumns}
                rows={job.recentApplications}
                getRowKey={(row) => row.id}
                empty={
                  <EmptyState
                    icon="group_off"
                    title="No applications yet"
                    description="Nobody has been associated with this job opening in Zoho Recruit."
                  />
                }
              />
              {job.recentApplications.length > 0 && (
                <CardFooter>
                  <Button variant="link" iconRight="arrow_downward" onClick={() => setTab('candidates')}>
                    View More Applications
                  </Button>
                </CardFooter>
              )}
            </Card>

            {/* Top Sources Performance */}
            <Card className="overflow-hidden">
              <CardHeader title="Top Sources Performance" />
              <Table>
                <THead>
                  <TR>
                    <TH>Platform</TH>
                    <TH className="text-right">App.</TH>
                    <TH className="text-right">Short.</TH>
                    <TH className="text-right">Conv.</TH>
                  </TR>
                </THead>
                <TBody>
                  {job.topSources.map((source) => (
                    <TR key={source.platform}>
                      <TD>
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: SERIES_COLORS[source.platform] ?? SERIES_FALLBACK,
                            }}
                          />
                          {source.platform}
                        </span>
                      </TD>
                      <TD className="text-right">{source.applications}</TD>
                      <TD className="text-right">{source.shortlisted}</TD>
                      <TD className="text-right text-on-surface-variant">{source.conversion}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </Card>
          </div>
        </>
      )}
    </AppShell>
  )
}

export default JobDetail
