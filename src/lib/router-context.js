import { createContext, useContext } from 'react'

/**
 * Router context + hook, kept separate from the provider component so the
 * module exports only non-components (keeps React Fast Refresh working).
 */
export const RouterContext = createContext(null)

export function useRouter() {
  const context = useContext(RouterContext)
  if (!context) throw new Error('useRouter must be used inside <RouterProvider>')
  return context
}
