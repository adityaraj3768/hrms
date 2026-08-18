import { RouterProvider } from './router'
import { useRouter } from './lib/router-context'
import { Dashboard } from './pages/Dashboard'
import { Candidates } from './pages/Candidates'
import { Jobs } from './pages/Jobs'
import { JobDetail } from './pages/JobDetail'
import { CandidateProfile } from './pages/CandidateProfile'
import { AppShell } from './components/layout/AppShell'
import { EmptyState } from './components/ui/EmptyState'
import { Button } from './components/ui/Button'

/** The five screens designed in Stitch. */
const ROUTES = {
  dashboard: Dashboard,
  candidates: Candidates,
  jobs: Jobs,
  'job-detail': JobDetail,
  'candidate-profile': CandidateProfile,
}

/**
 * Nav destinations that exist in the Stitch sidebar but have no designed screen.
 * They render the shared empty state rather than a dead link.
 */
const UNDESIGNED = {
  applications: 'Applications',
  pipeline: 'Pipeline',
  messages: 'Messages',
  analytics: 'Analytics',
  calendar: 'Calendar',
  settings: 'Settings',
}

function Routes() {
  const { route, navigate } = useRouter()
  const Page = ROUTES[route.name]

  if (Page) return <Page />

  return (
    <AppShell>
      <EmptyState
        icon="draw"
        title={`${UNDESIGNED[route.name] ?? 'This page'} has no Stitch design`}
        description="The Kinetic Talent project defines five screens. This destination appears in the navigation but was never designed, so nothing is invented for it here."
        action={
          <Button variant="primary" icon="dashboard" onClick={() => navigate('dashboard')}>
            Back to Dashboard
          </Button>
        }
      />
    </AppShell>
  )
}

export default function App() {
  return (
    <RouterProvider>
      <Routes />
    </RouterProvider>
  )
}
