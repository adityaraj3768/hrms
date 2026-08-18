import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Minimal data-fetching hooks.
 *
 * The app has five screens and one backend, so a query library would be more
 * configuration than code. What is genuinely needed is here and nothing else:
 * abort on unmount and on dependency change, a guard so a slow response cannot
 * overwrite a newer one, and a refetch handle for after a mutation.
 */

export function useQuery(fetcher, deps = [], { enabled = true, keepPreviousData = false } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled })
  const [nonce, setNonce] = useState(0)

  // Held in a ref so an inline arrow function does not retrigger the effect —
  // the dependency array is the caller's explicit statement of what matters.
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  useEffect(() => {
    if (!enabled) {
      setState((previous) => ({ ...previous, loading: false }))
      return undefined
    }

    const controller = new AbortController()
    let current = true

    setState((previous) => ({
      data: keepPreviousData ? previous.data : null,
      error: null,
      loading: true,
    }))

    fetcherRef
      .current(controller.signal)
      .then((data) => {
        if (current) setState({ data, error: null, loading: false })
      })
      .catch((error) => {
        if (!current || error.name === 'AbortError') return
        setState({ data: null, error, loading: false })
      })

    return () => {
      current = false
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, keepPreviousData, nonce])

  const refetch = useCallback(() => setNonce((value) => value + 1), [])

  return { ...state, refetch }
}

/** Fire-and-await writes, with the pending and error state the buttons need. */
export function useMutation(mutator) {
  const [state, setState] = useState({ loading: false, error: null })

  const mutatorRef = useRef(mutator)
  mutatorRef.current = mutator

  const mutate = useCallback(async (...args) => {
    setState({ loading: true, error: null })

    try {
      const result = await mutatorRef.current(...args)
      setState({ loading: false, error: null })
      return result
    } catch (error) {
      setState({ loading: false, error })
      throw error
    }
  }, [])

  const reset = useCallback(() => setState({ loading: false, error: null }), [])

  return { ...state, mutate, reset }
}

/**
 * Delays a value so typing in a search box does not issue a request per
 * keystroke — each one costs a Zoho API credit.
 */
export function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
