import { useCallback, useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Card, CardHeader, CardBody } from '../components/ui/Card'
import { StatCard, StatGrid } from '../components/ui/StatCard'
import { StatCardSkeleton, Skeleton } from '../components/ui/Skeleton'
import { DonutChart, ChartLegend, AreaChart, PipelineBar } from '../components/ui/Charts'
import { DataTable } from '../components/ui/Table'
import { StatusBadge } from '../components/ui/Badge'
import { AvatarLabel } from '../components/ui/Avatar'
import { Select, DropdownButton } from '../components/ui/Select'
import { Icon } from '../components/ui/Icon'
import { ErrorState, Notice } from '../components/ui/ErrorState'
import { cn } from '../lib/cn'
import { useRouter } from '../lib/router-context'
import { useQuery } from '../lib/use-query'
import { api } from '../lib/api'
import { CURRENT_USER, PERIOD_LABELS, daysForPeriod } from '../data'

const TREND_TONES = {
  primary: 'text-primary',
  success: 'text-secondary',
  accent: 'text-primary-container',
  danger: 'text-error',
}

function PipelineStage({ item }) {
  // The design draws a green up-arrow here unconditionally. With live figures a
  // stage can fall, so the arrow and colour follow the direction the API reports
  // — otherwise this panel would contradict the stat tile above it.
  const down = item.delta?.direction === 'down'

  return (
    <div className="min-w-0 flex-1">
      <p className={`font-body-sm text-body-sm ${TREND_TONES[item.tone]}`}>{item.stage}</p>
      <p className="mt-1 font-headline-lg text-headline-lg text-on-surface">
        {item.count.toLocaleString()}
      </p>
      <PipelineBar tone={item.tone} className="mt-2" />
      {item.share && (
        <>
          <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{item.share}</p>
          {item.delta && (
            <p
              className={cn(
                'mt-0.5 flex items-center gap-1 font-body-sm text-body-sm',
                down ? 'text-error' : 'text-secondary',
              )}
            >
              <Icon name={down ? 'arrow_downward' : 'arrow_upward'} size={12} />
              {item.delta.label}
            </p>
          )}
        </>
      )}
    </div>
  )
}

export function Dashboard() {
  const { navigate } = useRouter()

  /**
   * One period drives every panel. The three Stitch selectors each had their
   * own dropdown, but the underlying figures come from a single aggregation
   * over one window — three independent periods would show a pipeline that
   * disagrees with the trend beside it.
   */
  const [period, setPeriod] = useState(PERIOD_LABELS[0])
  const days = daysForPeriod(period)

  const { data, error, loading, refetch } = useQuery(
    useCallback((signal) => api.dashboard({ days }, signal), [days]),
    [days],
    { keepPreviousData: true },
  )

  const platforms = data?.platforms ?? []
  const platformTotal = platforms.reduce((sum, item) => sum + item.value, 0)

  const columns = [
    {
      key: 'candidate',
      header: 'Candidate',
      render: (row) => (
        <AvatarLabel
          name={row.candidate}
          size="sm"
          onClick={() => navigate('candidate-profile', { id: row.id })}
        />
      ),
    },
    { key: 'jobTitle', header: 'Job Title' },
    { key: 'platform', header: 'Platform' },
    { key: 'appliedOn', header: 'Applied On' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ]

  const periodSelect = (label) => (
    <Select
      size="sm"
      value={period}
      onChange={setPeriod}
      options={PERIOD_LABELS}
      aria-label={label}
      className="border-transparent bg-transparent"
    />
  )

  if (error) {
    return (
      <AppShell>
        <PageHeader title="Dashboard" description="Here's what's happening with your recruitment." />
        <Card>
          <ErrorState error={error} onRetry={refetch} title="Could not load the dashboard" />
        </Card>
      </AppShell>
    )
  }

  return (
    <AppShell
      headerAction={
        <Button variant="primary" icon="add" onClick={() => navigate('jobs')}>
          Create Job
        </Button>
      }
    >
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            Welcome back, {CURRENT_USER.name}! <span className="text-2xl">👋</span>
          </span>
        }
        description="Here's what's happening with your recruitment."
        actions={
          <DropdownButton icon="calendar_today">
            {data ? `${data.range.from} - ${data.range.to}` : `Last ${days} days`}
          </DropdownButton>
        }
      />

      <StatGrid columns={5}>
        {loading && !data
          ? Array.from({ length: 5 }).map((_, index) => (
              <StatCardSkeleton key={index} layout="stacked" />
            ))
          : data.stats.map((stat) => <StatCard key={stat.id} {...stat} layout="stacked" />)}
      </StatGrid>

      {data?.truncated && (
        <Notice className="mt-4">
          These figures are counted from the {data.sampleSize.toLocaleString()} most recent records.
          Your Zoho org holds more — raise <code>ANALYTICS_MAX_RECORDS</code> in the backend to widen
          the sample.
        </Notice>
      )}

      <div className="mt-lg grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Applications by Platform */}
        <Card>
          <CardHeader title="Applications by Platform" action={periodSelect('Platform period')} />
          <CardBody className="flex flex-col items-center gap-8 sm:flex-row">
            {loading && !data ? (
              <>
                <Skeleton className="h-50 w-50 rounded-full" />
                <div className="flex-1 space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-4 w-full" />
                  ))}
                </div>
              </>
            ) : (
              <>
                <DonutChart data={platforms} size={200} thickness={26} />
                <ChartLegend data={platforms} total={platformTotal} precision={0} />
              </>
            )}
          </CardBody>
        </Card>

        {/* Candidate Pipeline */}
        <Card>
          <CardHeader title="Candidate Pipeline" action={periodSelect('Pipeline period')} />
          <CardBody>
            <div className="flex flex-wrap gap-6">
              {loading && !data
                ? Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-7 w-20" />
                      <Skeleton className="h-1 w-full" />
                    </div>
                  ))
                : data.pipeline.map((item) => <PipelineStage key={item.stage} item={item} />)}
            </div>
            <p className="mt-6 text-center font-body-sm text-body-sm text-on-surface-variant">
              Percentage shown is calculated based on total applications
            </p>
          </CardBody>
        </Card>

        {/* Recent Applications */}
        <Card className="overflow-hidden">
          <CardHeader
            title="Recent Applications"
            action={
              <Button variant="link" onClick={() => navigate('candidates')}>
                View All
              </Button>
            }
          />
          <DataTable
            columns={columns}
            rows={data?.recentApplications ?? []}
            loading={loading && !data}
            getRowKey={(row) => row.id}
          />
        </Card>

        {/* Applications Trend */}
        <Card>
          <CardHeader title="Applications Trend" action={periodSelect('Trend period')} />
          <CardBody>
            {loading && !data ? (
              <Skeleton className="h-65 w-full rounded-lg" />
            ) : (
              <AreaChart data={data.trend} height={260} />
            )}
          </CardBody>
        </Card>
      </div>
    </AppShell>
  )
}

export default Dashboard
