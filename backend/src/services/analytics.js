import { fetchAllPages } from '../zoho/client.js'
import { MODULES, MAX_PER_PAGE } from '../zoho/modules.js'
import { config } from '../config/index.js'
import { TtlCache } from '../lib/cache.js'
import { platformBreakdown } from '../domain/sources.js'
import { formatDate, percent, toDayKey } from '../domain/format.js'
import { mapCandidate } from '../mappers/candidate.js'
import { mapJob } from '../mappers/job.js'

/**
 * Dashboard aggregation.
 *
 * Recruit APIv2 exposes no aggregate or count endpoint, so every metric here is
 * counted from records the backend pages through itself. Two consequences are
 * made explicit rather than hidden:
 *
 *   - the sample is bounded by ANALYTICS_MAX_RECORDS, and the response reports
 *     `truncated` when the org has more records than that
 *   - the result is cached for ANALYTICS_CACHE_TTL_MS, because a dashboard that
 *     re-pages 1,000 records on every mount would eat the daily credit budget
 *     before lunch
 */

const cache = new TtlCache(config.analytics.cacheTtlMs)

const STAGE_ORDER = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Hired', 'Rejected']

/** Stages that mean "reached at least this far", for funnel counting. */
const AT_LEAST = {
  Shortlisted: ['Shortlisted', 'Interview', 'Offered', 'Hired'],
  Interview: ['Interview', 'Offered', 'Hired'],
  Offered: ['Offered', 'Hired'],
}

function startOfDay(date) {
  const copy = new Date(date)
  copy.setUTCHours(0, 0, 0, 0)
  return copy
}

function daysAgo(days) {
  return startOfDay(new Date(Date.now() - days * 86_400_000))
}

/**
 * Percentage change against the preceding window of equal length — the
 * "18% vs last 30 days" line under each tile. Returns null when the previous
 * window is empty, because "∞% up" is not a useful thing to render.
 */
function delta(records, { days, predicate = () => true }) {
  const windowStart = daysAgo(days).getTime()
  const previousStart = daysAgo(days * 2).getTime()

  let current = 0
  let previous = 0

  for (const record of records) {
    if (!predicate(record)) continue
    const time = record.appliedOn ? Date.parse(record.appliedOn) : NaN
    if (Number.isNaN(time)) continue

    if (time >= windowStart) current += 1
    else if (time >= previousStart) previous += 1
  }

  if (previous === 0) return null

  const change = ((current - previous) / previous) * 100
  return {
    label: `${Math.abs(change).toFixed(0)}% vs last ${days} days`,
    direction: change >= 0 ? 'up' : 'down',
  }
}

function countStage(candidates, stage) {
  const matching = AT_LEAST[stage] ?? [stage]
  return candidates.filter((candidate) => matching.includes(candidate.stage)).length
}

/** One point per day over the window, with labels thinned to four or five. */
function buildTrend(candidates, days) {
  const buckets = new Map()
  const start = daysAgo(days - 1)

  for (let index = 0; index < days; index += 1) {
    const date = new Date(start.getTime() + index * 86_400_000)
    buckets.set(date.toISOString().slice(0, 10), 0)
  }

  for (const candidate of candidates) {
    const key = toDayKey(candidate.appliedOn)
    if (key && buckets.has(key)) buckets.set(key, buckets.get(key) + 1)
  }

  const labelEvery = Math.max(1, Math.floor(days / 4))
  const entries = [...buckets.entries()]
  const lastIndex = entries.length - 1

  /**
   * The AreaChart hides the tick when `x` is empty, which is how the design
   * gets four labels across thirty points. The final point is labelled too,
   * but only when it is far enough from the previous label to not overlap it —
   * at 30 days the regular labels land on day 28, one pixel from day 29.
   */
  const labelled = (index) =>
    index % labelEvery === 0 || (index === lastIndex && lastIndex % labelEvery >= labelEvery / 2)

  return entries.map(([day, value], index) => ({
    x: labelled(index) ? formatDate(day) : '',
    y: value,
    date: day,
  }))
}

async function loadSample() {
  const [candidates, jobs] = await Promise.all([
    fetchAllPages(`/${MODULES.CANDIDATES}`, {
      query: { sort_by: 'Created_Time', sort_order: 'desc' },
      maxRecords: config.analytics.maxRecords,
      perPage: MAX_PER_PAGE,
    }),
    fetchAllPages(`/${MODULES.JOB_OPENINGS}`, {
      query: { sort_by: 'Created_Time', sort_order: 'desc' },
      maxRecords: config.analytics.maxRecords,
      perPage: MAX_PER_PAGE,
    }),
  ])

  return {
    candidates: candidates.records.map(mapCandidate),
    jobs: jobs.records.map(mapJob),
    truncated: candidates.truncated || jobs.truncated,
  }
}

/**
 * The five tiles above the Candidates table.
 * Unlike the dashboard funnel these are *exact* stage counts, not "reached at
 * least this far" — the table below them filters by exact stage too, so the
 * tile and the row count have to agree.
 */
function candidateStats(stageCounts, total) {
  return [
    { id: 'total', label: 'Total Candidates', value: total, icon: 'group', tone: 'primary' },
    { id: 'applied', label: 'Applied', value: stageCounts.Applied, icon: 'person_add', tone: 'success' },
    { id: 'shortlisted', label: 'Shortlisted', value: stageCounts.Shortlisted, icon: 'star', tone: 'warning' },
    { id: 'interview', label: 'Interview', value: stageCounts.Interview, icon: 'calendar_month', tone: 'accent' },
    { id: 'rejected', label: 'Rejected', value: stageCounts.Rejected, icon: 'cancel', tone: 'danger' },
  ].map((stat) => ({ ...stat, value: stat.value.toLocaleString('en-US') }))
}

function jobBreakdown(jobs) {
  const byStatus = (status) => jobs.filter((job) => job.status === status).length
  const applications = jobs.reduce((sum, job) => sum + (job.applications ?? 0), 0)

  return {
    stats: [
      { id: 'total-jobs', label: 'Total Jobs', value: jobs.length, icon: 'work', tone: 'primary' },
      { id: 'active-jobs', label: 'Active Jobs', value: byStatus('Active'), icon: 'person_check', tone: 'success' },
      { id: 'draft-jobs', label: 'Draft Jobs', value: byStatus('Draft'), icon: 'description', tone: 'warning' },
      { id: 'total-applications', label: 'Total Applications', value: applications, icon: 'inbox', tone: 'accent' },
    ].map((stat) => ({ ...stat, value: stat.value.toLocaleString('en-US') })),

    tabs: [
      { id: 'all', label: 'All Jobs', count: jobs.length },
      { id: 'active', label: 'Active', count: byStatus('Active') },
      { id: 'draft', label: 'Draft', count: byStatus('Draft') },
      { id: 'closed', label: 'Closed', count: byStatus('Closed') },
      { id: 'hold', label: 'On Hold', count: byStatus('On Hold') },
    ],
  }
}

export async function getDashboard({ days = 30 } = {}) {
  return cache.wrap(`dashboard:${days}`, async () => {
    const { candidates, jobs, truncated } = await loadSample()

    const total = candidates.length
    const shortlisted = countStage(candidates, 'Shortlisted')
    const interview = countStage(candidates, 'Interview')
    const rejected = countStage(candidates, 'Rejected')
    const activeJobs = jobs.filter((job) => job.status === 'Active')

    const stageCounts = Object.fromEntries(
      STAGE_ORDER.map((stage) => [
        stage,
        candidates.filter((candidate) => candidate.stage === stage).length,
      ]),
    )

    const jobs_ = jobBreakdown(jobs)

    const newJobsThisWeek = jobs.filter(
      (job) => job.createdAt && Date.parse(job.createdAt) >= daysAgo(7).getTime(),
    ).length

    const range = {
      from: formatDate(daysAgo(days - 1)),
      to: formatDate(new Date()),
      days,
    }

    return {
      range,
      truncated,
      sampleSize: total,

      stats: [
        {
          id: 'active-jobs',
          label: 'Active Jobs',
          value: String(activeJobs.length),
          icon: 'work',
          tone: 'accent',
          delta: newJobsThisWeek
            ? { label: `${newJobsThisWeek} new this week`, direction: 'up' }
            : null,
        },
        {
          id: 'total-candidates',
          label: 'Total Candidates',
          value: total.toLocaleString('en-US'),
          icon: 'group',
          tone: 'success',
          delta: delta(candidates, { days }),
        },
        {
          id: 'shortlisted',
          label: 'Shortlisted',
          value: shortlisted.toLocaleString('en-US'),
          icon: 'person_check',
          tone: 'primary',
          delta: delta(candidates, {
            days,
            predicate: (candidate) => AT_LEAST.Shortlisted.includes(candidate.stage),
          }),
        },
        {
          id: 'interviews',
          label: 'Interviews',
          value: interview.toLocaleString('en-US'),
          icon: 'calendar_month',
          tone: 'warning',
          delta: delta(candidates, {
            days,
            predicate: (candidate) => AT_LEAST.Interview.includes(candidate.stage),
          }),
        },
        {
          id: 'rejected',
          label: 'Rejected',
          value: rejected.toLocaleString('en-US'),
          icon: 'cancel',
          tone: 'danger',
          delta: delta(candidates, {
            days,
            predicate: (candidate) => candidate.stage === 'Rejected',
          }),
        },
      ],

      platforms: platformBreakdown(candidates),

      /**
       * `delta` carries its direction rather than just a label, so the funnel
       * and the stat tile above it cannot disagree about which way a figure
       * moved — they are computed from the same window.
       */
      pipeline: [
        { stage: 'Applied', count: total, share: null, delta: null, tone: 'primary' },
        {
          stage: 'Shortlisted',
          count: shortlisted,
          share: percent(shortlisted, total),
          delta: delta(candidates, {
            days,
            predicate: (candidate) => AT_LEAST.Shortlisted.includes(candidate.stage),
          }),
          tone: 'success',
        },
        {
          stage: 'Interview',
          count: interview,
          share: percent(interview, total),
          delta: delta(candidates, {
            days,
            predicate: (candidate) => AT_LEAST.Interview.includes(candidate.stage),
          }),
          tone: 'accent',
        },
        {
          stage: 'Rejected',
          count: rejected,
          share: percent(rejected, total),
          delta: delta(candidates, {
            days,
            predicate: (candidate) => candidate.stage === 'Rejected',
          }),
          tone: 'danger',
        },
      ],

      recentApplications: candidates.slice(0, 5).map((candidate) => ({
        id: candidate.id,
        candidate: candidate.name,
        jobTitle: candidate.title ?? '—',
        platform: candidate.source,
        appliedOn: candidate.appliedDate,
        status: candidate.stage,
      })),

      trend: buildTrend(candidates, days),

      stageCounts,

      /**
       * The Candidates and Jobs screens read their stat rows from here rather
       * than each computing their own: one cached aggregation instead of three
       * fan-outs over the same records.
       */
      candidateStats: candidateStats(stageCounts, total),
      jobStats: jobs_.stats,
      jobTabs: jobs_.tabs,
    }
  })
}

/** Called after any write so the next dashboard load reflects it. */
export function invalidateAnalytics() {
  cache.invalidate()
}
