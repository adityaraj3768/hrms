import { useCallback, useEffect, useMemo, useState } from 'react'
import { RouterContext } from './lib/router-context'

/**
 * Tiny in-memory router with hash sync.
 *
 * The five Stitch screens form a closed navigation graph (Jobs → Job Detail,
 * Candidates → Candidate Profile), so a state router keeps the app dependency
 * free. The location hash mirrors the active route *including the record id*
 * (`#/candidate-profile/5689980000017000001`), which matters now that the
 * detail screens load a specific record from the API: without the id in the
 * URL, a reload or a shared link would land on a page with nothing to fetch.
 *
 * Swap this module for react-router without touching any component: everything
 * navigates through `useRouter().navigate(name, params)`.
 */

const DEFAULT_ROUTE = 'dashboard'

function routeFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim()
  const [name, id] = raw.split('/')

  return {
    name: name || DEFAULT_ROUTE,
    params: id ? { id: decodeURIComponent(id) } : {},
  }
}

function hashFor(name, params) {
  return params?.id ? `#/${name}/${encodeURIComponent(params.id)}` : `#/${name}`
}

export function RouterProvider({ initial, children }) {
  const [route, setRoute] = useState(() => initial ?? routeFromHash())

  const navigate = useCallback((name, params = {}) => {
    setRoute({ name, params })

    const hash = hashFor(name, params)
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash)
    }

    // Pages are their own scroll container; reset it on navigation.
    document.querySelector('main')?.scrollTo({ top: 0 })
  }, [])

  // Keep back/forward buttons working.
  useEffect(() => {
    const onPopState = () => setRoute(routeFromHash())
    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)

    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [])

  const value = useMemo(() => ({ route, navigate }), [route, navigate])

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
}
