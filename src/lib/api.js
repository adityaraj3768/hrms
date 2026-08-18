/**
 * The one place the frontend talks to the backend.
 *
 * Nothing here knows about Zoho. The backend already speaks the vocabulary the
 * screens use — stages are "Shortlisted", not "Qualified"; dates arrive as
 * "14 May 2025" — so components stay free of translation logic and there is a
 * single seam to mock in tests.
 */

const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api'

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

function buildUrl(path, query) {
  const url = new URL(`${BASE}${path}`, window.location.origin)

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    url.searchParams.set(key, String(value))
  }

  return url
}

async function request(path, { method = 'GET', query, body, signal } = {}) {
  let response

  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    // An aborted request is a navigation, not a failure — let callers ignore it.
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the server. Is the backend running on port 4000?', {
      code: 'NETWORK_ERROR',
    })
  }

  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(payload?.error?.message ?? `Request failed (${response.status})`, {
      status: response.status,
      code: payload?.error?.code,
      details: payload?.error?.details,
    })
  }

  return payload
}

const get = (path, query, signal) => request(path, { query, signal })
const post = (path, body, signal) => request(path, { method: 'POST', body, signal })
const patch = (path, body, signal) => request(path, { method: 'PATCH', body, signal })
const remove = (path, signal) => request(path, { method: 'DELETE', signal })

export const api = {
  health: (signal) => get('/health', undefined, signal),

  auth: {
    status: (signal) => get('/auth/status', undefined, signal),
    authorizeUrl: () => `${BASE}/auth/authorize`,
  },

  /** Metric tiles, charts and recent activity for the Dashboard, Candidates and Jobs screens. */
  dashboard: ({ days } = {}, signal) => get('/dashboard', { days }, signal).then((r) => r.data),

  candidates: {
    list: (params, signal) => get('/candidates', params, signal),
    get: (id, signal) => get(`/candidates/${id}`, undefined, signal).then((r) => r.data),
    create: (payload) => post('/candidates', payload).then((r) => r.data),
    update: (id, payload) => patch(`/candidates/${id}`, payload).then((r) => r.data),
    remove: (id) => remove(`/candidates/${id}`).then((r) => r.data),
    jobs: (id, signal) => get(`/candidates/${id}/jobs`, undefined, signal).then((r) => r.data),
    notes: (id, signal) => get(`/candidates/${id}/notes`, undefined, signal).then((r) => r.data),
    addNote: (id, payload) => post(`/candidates/${id}/notes`, payload).then((r) => r.data),

    /** Change Status — `jobIds` scopes the move to specific applications. */
    setStage: ({ candidateIds, stage, jobIds, comments }) =>
      post('/candidates/stage', { candidateIds, stage, jobIds, comments }).then((r) => r.data),

    associate: ({ candidateIds, jobIds, comments }) =>
      post('/candidates/associate', { candidateIds, jobIds, comments }).then((r) => r.data),
  },

  jobs: {
    list: (params, signal) => get('/jobs', params, signal),
    get: (id, signal) => get(`/jobs/${id}`, undefined, signal).then((r) => r.data),
    create: (payload) => post('/jobs', payload).then((r) => r.data),
    update: (id, payload) => patch(`/jobs/${id}`, payload).then((r) => r.data),
    remove: (id) => remove(`/jobs/${id}`).then((r) => r.data),
    candidates: (id, params, signal) => get(`/jobs/${id}/candidates`, params, signal),
  },

  meta: {
    filters: (signal) => get('/meta/filters', undefined, signal).then((r) => r.data),
    modules: (signal) => get('/meta/modules', undefined, signal).then((r) => r.data),
    fields: (module, signal) => get(`/meta/fields/${module}`, undefined, signal).then((r) => r.data),
  },
}

export default api
