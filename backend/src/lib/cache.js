/**
 * TTL cache with request coalescing.
 *
 * Zoho charges API credits per call and caps concurrency, so two dashboards
 * opening at once must not trigger two identical fan-outs. `wrap` therefore
 * caches the *promise*, not just the settled value.
 */
export class TtlCache {
  #entries = new Map()

  #inflight = new Map()

  constructor(defaultTtlMs = 60_000) {
    this.defaultTtlMs = defaultTtlMs
  }

  get(key) {
    const entry = this.#entries.get(key)
    if (!entry) return undefined

    if (entry.expiresAt <= Date.now()) {
      this.#entries.delete(key)
      return undefined
    }

    return entry.value
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    this.#entries.set(key, { value, expiresAt: Date.now() + ttlMs })
    return value
  }

  delete(key) {
    this.#entries.delete(key)
    this.#inflight.delete(key)
  }

  /** Drops every entry whose key contains `fragment` — used to bust on writes. */
  invalidate(fragment) {
    if (fragment === undefined) {
      this.#entries.clear()
      this.#inflight.clear()
      return
    }

    for (const key of this.#entries.keys()) {
      if (key.includes(fragment)) this.#entries.delete(key)
    }
  }

  async wrap(key, producer, ttlMs = this.defaultTtlMs) {
    const cached = this.get(key)
    if (cached !== undefined) return cached

    const pending = this.#inflight.get(key)
    if (pending) return pending

    const promise = (async () => producer())()
      .then((value) => {
        this.set(key, value, ttlMs)
        return value
      })
      .finally(() => {
        this.#inflight.delete(key)
      })

    this.#inflight.set(key, promise)
    return promise
  }
}

export default TtlCache
