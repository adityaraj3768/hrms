import { useCallback, useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { PageHeader, MetaItem } from '../components/layout/PageHeader'
import { Button, IconButton } from '../components/ui/Button'
import { Card, CardHeader, CardBody } from '../components/ui/Card'
import { Badge, StatusBadge, StatusDot } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { DonutChart, ChartLegend } from '../components/ui/Charts'
import { Tabs } from '../components/ui/Tabs'
import { DataTable } from '../components/ui/Table'
import { Skeleton } from '../components/ui/Skeleton'
import { Icon } from '../components/ui/Icon'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { cn } from '../lib/cn'
import { useRouter } from '../lib/router-context'
import { useMutation, useQuery } from '../lib/use-query'
import { api } from '../lib/api'
import { CANDIDATE_PROFILE_TABS, CANDIDATE_QUICK_ACTIONS } from '../data'

/* --- Pipeline rail ------------------------------------------------------- */

const NODE_STATE = {
  done: 'bg-primary text-on-primary',
  current: 'bg-secondary-container text-on-secondary-container ring-4 ring-secondary-fixed/40',
  upcoming: 'bg-surface-container-high text-outline',
}

function PipelineRail({ stages }) {
  return (
    <div className="flex items-start gap-0 overflow-x-auto pb-2 scrollbar-hide">
      {stages.map((step, index) => (
        <div key={step.stage} className="flex min-w-[104px] shrink-0 flex-col items-center">
          <div className="flex w-full items-center">
            <span
              className={cn(
                'h-0.5 flex-1',
                index === 0
                  ? 'bg-transparent'
                  : stages[index - 1].state === 'done'
                    ? 'bg-primary'
                    : 'bg-outline-variant',
              )}
            />
            <span
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
                NODE_STATE[step.state],
              )}
            >
              <Icon name={step.icon} size={22} fill={step.state !== 'upcoming'} />
            </span>
            <span
              className={cn(
                'h-0.5 flex-1',
                index === stages.length - 1 ? 'bg-transparent' : 'bg-outline-variant',
              )}
            />
          </div>

          <p
            className={cn(
              'mt-2 text-center font-label-md text-label-md',
              step.state === 'upcoming' ? 'text-on-surface-variant' : 'text-on-surface',
            )}
          >
            {step.stage}
          </p>
          <p className="mt-0.5 text-center font-body-sm text-body-sm text-on-surface-variant">
            {step.date ?? '–'}
          </p>
        </div>
      ))}
    </div>
  )
}

/* --- Contact rows -------------------------------------------------------- */

function ContactRow({ icon, children, href }) {
  const Component = href ? 'a' : 'div'

  return (
    <Component
      href={href}
      {...(href?.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
      className={cn(
        'flex items-center gap-3 py-2 font-body-md text-body-md',
        href ? 'text-primary hover:underline' : 'text-on-surface',
      )}
    >
      <Icon name={icon} size={20} className="text-outline" />
      <span className="min-w-0 truncate">{children}</span>
    </Component>
  )
}

function DetailRow({ label, value, sub }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <span className="font-body-md text-body-md text-on-surface-variant">{label}</span>
      <span className="text-right font-label-md text-label-md text-on-surface">
        {value}
        {sub && (
          <span className="ml-1 font-body-sm text-body-sm text-on-surface-variant">({sub})</span>
        )}
      </span>
    </div>
  )
}

/* --- Notes tab ----------------------------------------------------------- */

function NotesTab({ notes, onAdd, adding }) {
  const [content, setContent] = useState('')

  if (notes.length === 0 && !onAdd) {
    return (
      <EmptyState icon="sticky_note_2" title="No notes yet" description="Notes added in Zoho Recruit appear here." />
    )
  }

  return (
    <div className="p-lg">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const trimmed = content.trim()
          if (!trimmed) return
          onAdd(trimmed).then(() => setContent(''))
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Add a note…"
          aria-label="Note content"
          className="min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-bright px-3 py-2 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
        />
        <Button type="submit" variant="primary" icon="note_add" disabled={adding || !content.trim()}>
          {adding ? 'Saving…' : 'Add note'}
        </Button>
      </form>

      {notes.length === 0 ? (
        <p className="mt-6 text-center font-body-md text-body-md text-on-surface-variant">
          No notes on this candidate yet.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-lg border border-outline-variant p-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-label-md text-label-md text-on-surface">{note.title}</p>
                <p className="shrink-0 font-body-sm text-body-sm text-on-surface-variant">
                  {note.createdDate}
                </p>
              </div>
              <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
                {note.content}
              </p>
              {note.author && (
                <p className="mt-2 font-body-sm text-body-sm text-outline">— {note.author}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* --- Page ---------------------------------------------------------------- */

export function CandidateProfile() {
  const { route, navigate } = useRouter()
  const candidateId = route.params.id
  const [tab, setTab] = useState('applications')

  const {
    data: candidate,
    loading,
    error,
    refetch,
  } = useQuery(
    useCallback((signal) => api.candidates.get(candidateId, signal), [candidateId]),
    [candidateId],
    { enabled: Boolean(candidateId) },
  )

  /**
   * Quick actions and the notes form write straight through to Zoho and then
   * refetch, so the pipeline rail and stage badge reflect what Recruit now
   * holds rather than an optimistic guess that a workflow rule might override.
   */
  const stageMutation = useMutation(async (stage) => {
    await api.candidates.setStage({ candidateIds: [candidateId], stage })
    await refetch()
  })

  const noteMutation = useMutation(async (content) => {
    await api.candidates.addNote(candidateId, { title: 'Note', content })
    await refetch()
  })

  if (!candidateId) {
    return (
      <AppShell>
        <EmptyState
          icon="person_off"
          title="No candidate selected"
          description="Open a candidate from the Candidates list to see their pipeline, applications and resume."
          action={
            <Button variant="primary" icon="group" onClick={() => navigate('candidates')}>
              Browse candidates
            </Button>
          }
        />
      </AppShell>
    )
  }

  if (error) {
    return (
      <AppShell>
        <PageHeader
          breadcrumb={[{ label: 'Candidates', to: 'candidates' }, { label: 'Candidate' }]}
          title="Candidate"
        />
        <Card>
          <ErrorState error={error} onRetry={refetch} title="Could not load this candidate" />
        </Card>
      </AppShell>
    )
  }

  if (loading || !candidate) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-80" />
          <div className="grid grid-cols-1 gap-4 pt-4 xl:grid-cols-[320px_minmax(0,1fr)]">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        </div>
      </AppShell>
    )
  }

  const platformTotal = candidate.platforms.reduce((sum, item) => sum + item.value, 0)

  const tabs = CANDIDATE_PROFILE_TABS.map((entry) => {
    if (entry.id === 'applications') return { ...entry, count: candidate.applications.length }
    if (entry.id === 'notes') return { ...entry, count: candidate.notes.length }
    return entry
  })

  const columns = [
    {
      key: 'jobTitle',
      header: 'Job Title',
      render: (row) => (
        <button
          type="button"
          onClick={() => navigate('job-detail', { id: row.id })}
          className="group text-left"
        >
          <p className="font-label-md text-label-md text-on-surface group-hover:text-primary">
            {row.jobTitle}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{row.reference}</p>
        </button>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      render: (row) => (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor:
                row.source === 'LinkedIn'
                  ? 'var(--color-primary-container)'
                  : 'var(--color-secondary-fixed-dim)',
            }}
          />
          {row.source}
        </span>
      ),
    },
    {
      key: 'appliedOn',
      header: 'Applied On',
      render: (row) => (
        <div>
          <p className="whitespace-nowrap font-body-md text-body-md text-on-surface">
            {row.appliedDate}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{row.appliedTime}</p>
        </div>
      ),
    },
    {
      key: 'stage',
      header: 'Current Stage',
      render: (row) => <StatusBadge status={row.stage} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusDot status={row.status} className="text-secondary" />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <IconButton icon="more_vert" label={`Actions for ${row.jobTitle}`} className="h-8 w-8" />
      ),
    },
  ]

  return (
    <AppShell>
      <PageHeader
        breadcrumb={[{ label: 'Candidates', to: 'candidates' }, { label: candidate.name }]}
        title={candidate.name}
        titleAdornment={
          <>
            <StatusBadge status={candidate.stage} size="lg" />
            <button
              type="button"
              aria-label="Star candidate"
              className="text-outline transition-colors hover:text-tertiary-fixed-dim"
            >
              <Icon name="star" size={24} />
            </button>
          </>
        }
        meta={
          <>
            {candidate.title && <MetaItem icon="work">{candidate.title}</MetaItem>}
            {candidate.location && <MetaItem icon="location_on">{candidate.location}</MetaItem>}
            {candidate.experience && <MetaItem icon="schedule">{candidate.experience}</MetaItem>}
          </>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon="send"
              onClick={() =>
                candidate.email && window.open(`mailto:${candidate.email}`, '_self')
              }
            >
              Send Message
            </Button>
            <Button variant="secondary" icon="note_add" onClick={() => setTab('notes')}>
              Add Note
            </Button>
            <Button variant="primary" icon="more_vert" iconRight="expand_more">
              Actions
            </Button>
          </>
        }
      />

      {stageMutation.error && (
        <div className="mb-4">
          <ErrorState
            error={stageMutation.error}
            onRetry={stageMutation.reset}
            title="Could not move this candidate"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        {/* ---------------- Left rail ---------------- */}
        <div className="flex flex-col gap-4">
          <Card>
            <div className="flex flex-col items-center rounded-t-xl bg-surface-container-low px-lg pb-6 pt-8">
              <Avatar name={candidate.name} src={candidate.photo} size="xl" ring />
            </div>

            <CardBody className="pt-4">
              {candidate.email && <ContactRow icon="mail">{candidate.email}</ContactRow>}
              {candidate.phone && <ContactRow icon="call">{candidate.phone}</ContactRow>}
              {candidate.linkedin && (
                <ContactRow icon="link" href={candidate.linkedin}>
                  LinkedIn Profile
                </ContactRow>
              )}

              <hr className="my-3 border-outline-variant" />

              <DetailRow
                label="Source"
                value={
                  <span className="flex items-center justify-end gap-1.5">
                    <Icon name="link" size={16} className="text-outline" />
                    {candidate.source}
                  </span>
                }
              />
              <DetailRow
                label="Applied On"
                value={candidate.appliedDate ?? '—'}
                sub={candidate.appliedTime}
              />
              <DetailRow label="Candidate ID" value={candidate.reference} />
              <DetailRow label="Total Applications" value={candidate.totalApplications} />
            </CardBody>
          </Card>

          {/* Resume */}
          <Card>
            <CardHeader title="Resume" />
            <CardBody>
              {candidate.resume ? (
                <>
                  <div className="flex items-center gap-3 rounded-lg border border-dashed border-outline-variant bg-surface-container-low p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-error-container text-error">
                      <Icon name="picture_as_pdf" size={22} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-label-md text-label-md text-on-surface">
                        {candidate.resume.name}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Updated on {candidate.resume.updatedOn}
                      </p>
                    </div>
                  </div>

                  {/* The backend streams the file with the OAuth header attached;
                      the browser never holds a Zoho token. */}
                  <a
                    href={candidate.resume.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant px-4 py-2 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-low"
                  >
                    <Icon name="visibility" size={18} />
                    View Resume
                  </a>
                </>
              ) : (
                <p className="font-body-md text-body-md text-on-surface-variant">
                  No resume attached to this candidate in Zoho Recruit.
                </p>
              )}
            </CardBody>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader title="Quick Actions" />
            <CardBody className="px-2 pb-2">
              {CANDIDATE_QUICK_ACTIONS.filter((action) => action.stage !== candidate.stage).map(
                (action) => (
                  <button
                    key={action.id}
                    type="button"
                    disabled={stageMutation.loading}
                    onClick={() => stageMutation.mutate(action.stage).catch(() => {})}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Icon name={action.icon} size={20} className="text-outline" />
                    <span className="flex-1 font-label-md text-label-md text-on-surface">
                      {action.label}
                    </span>
                    <Icon name="chevron_right" size={18} className="text-outline" />
                  </button>
                ),
              )}
            </CardBody>
          </Card>
        </div>

        {/* ---------------- Right column ---------------- */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Candidate Pipeline */}
          <Card>
            <CardHeader
              title="Candidate Pipeline"
              action={
                <Button variant="link" iconRight="arrow_forward" onClick={() => setTab('applications')}>
                  View Full Pipeline
                </Button>
              }
            />
            <CardBody>
              <PipelineRail stages={candidate.pipeline} />
            </CardBody>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Applications by Platform */}
            <Card>
              <CardHeader title="Applications by Platform" />
              <CardBody className="flex flex-col items-center gap-6 sm:flex-row">
                <DonutChart
                  data={candidate.platforms}
                  size={150}
                  thickness={20}
                  centerLabel="TOTAL"
                />
                <ChartLegend data={candidate.platforms} total={platformTotal} precision={0} />
              </CardBody>
            </Card>

            {/* Skills & Endorsements */}
            <Card>
              <CardHeader title="Skills & Endorsements" />
              <CardBody>
                {candidate.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <Badge
                        key={skill}
                        tone="accent"
                        size="lg"
                        outline
                        className="rounded-lg font-body-md text-body-md"
                      >
                        {skill}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    No skills recorded on this candidate.
                  </p>
                )}
              </CardBody>
            </Card>
          </div>

          {/* Tabbed detail */}
          <Card className="overflow-hidden">
            <Tabs tabs={tabs} value={tab} onChange={setTab} className="px-2 pt-2" />

            {tab === 'applications' ? (
              <DataTable
                columns={columns}
                rows={candidate.applications}
                getRowKey={(row) => row.id}
                empty={
                  <EmptyState
                    icon="work_off"
                    title="Not associated with any job"
                    description="Associate this candidate with a job opening in Zoho Recruit to start a pipeline."
                  />
                }
              />
            ) : tab === 'notes' ? (
              <NotesTab
                notes={candidate.notes}
                adding={noteMutation.loading}
                onAdd={(content) => noteMutation.mutate(content).catch(() => {})}
              />
            ) : (
              <EmptyState
                icon="construction"
                title={`${tabs.find((item) => item.id === tab)?.label} is not designed yet`}
                description="The Stitch project only specifies the Applications tab for this screen. This placeholder reuses the shared empty state."
                action={
                  <Button variant="secondary" onClick={() => setTab('applications')}>
                    Back to Applications
                  </Button>
                }
              />
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  )
}

export default CandidateProfile
