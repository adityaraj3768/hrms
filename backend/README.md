# HRMS Backend — Zoho Recruit APIv2 gateway

An Express server that sits between the Kinetic Talent frontend and
[Zoho Recruit APIv2](https://www.zoho.com/recruit/developer-guide/apiv2/).

It exists for three reasons:

1. **The refresh token must stay server-side.** It never expires, so a leaked
   one is permanent org-wide access. The browser never sees a Zoho credential.
2. **Zoho speaks a different vocabulary than the screens do.** `Candidate_Status`
   is an editable picklist with values like `Qualified` and `Junk Candidate`; the
   UI knows six stages. That translation happens once, here.
3. **APIv2 has no aggregation endpoint.** The dashboard's counts, funnel, donut
   and trend are computed by paging records server-side, cached, and served as
   one response — instead of the browser making dozens of calls per screen.

---

## Quick start

```bash
cd backend
npm install
cp .env.example .env      # fill in the Zoho values
npm run dev               # http://localhost:4000
```

**Without credentials the server still runs.** `DEMO_MODE=auto` (the default)
detects that Zoho is not configured and serves an in-memory fixture set through
the exact same mappers, so the frontend is never blank. `npm run doctor` tells
you which mode you are in.

---

## Connecting a real Zoho org

### 1. Register a client

At <https://api-console.zoho.com>, create a **Server-based Application**.
Set the redirect URI to exactly:

```
http://localhost:4000/api/auth/callback
```

Copy the Client ID and Client Secret into `backend/.env`.

> Register the client at the API console of **your** data centre. A client
> created at `api-console.zoho.com` does not work against an account in the EU
> or India DC — it fails with `invalid_client`.

### 2. Set your data centre

`ZOHO_DC` accepts `us | eu | in | au | jp | cn | ca | sa`. It is only a default:
the OAuth callback returns `location` and the token exchange returns
`api_domain`, and both override it. Getting it wrong up front costs one extra
consent round-trip, not a broken install.

### 3. Grant access

Start the server and open:

```
http://localhost:4000/api/auth/authorize
```

Approve the consent screen. The callback exchanges the code, writes the refresh
token to `.zoho-tokens.json` (mode 0600, gitignored) and redirects to the
frontend. That is a one-time step — the token does not expire.

If the browser cannot reach the callback host (remote box, locked-down network):

```bash
npm run authorize            # prints the consent URL
npm run authorize -- <code>  # exchanges a code pasted from the callback
```

The grant token is valid for **one minute**.

### 4. Verify

```bash
npm run doctor
```

It walks the same path the app does and reports where it stops — configuration,
tokens, then four live calls.

| Symptom | Cause |
| --- | --- |
| `invalid_client` | Wrong client id/secret, or client registered in another DC |
| `redirect_uri_mismatch` | `ZOHO_REDIRECT_URI` differs from the API console, character for character |
| `invalid_code` | Grant token expired (one minute) or already used |
| `INVALID_TOKEN` on every call | Wrong `ZOHO_DC` |
| `OAUTH_SCOPE_MISMATCH` | `ZOHO_SCOPES` is missing a permission — re-run the consent flow after fixing it |

---

## API

All responses are `{ data, meta? }`; errors are
`{ error: { code, message, details? } }`.

### Auth

| Method | Path | |
| --- | --- | --- |
| `GET` | `/api/auth/status` | Connection state, DC, token expiry |
| `GET` | `/api/auth/authorize` | 302 to Zoho's consent screen |
| `GET` | `/api/auth/callback` | Zoho's redirect target |
| `POST` | `/api/auth/refresh` | Force an access-token refresh |
| `POST` | `/api/auth/revoke` | Revoke and forget the refresh token |

### Candidates

| Method | Path | |
| --- | --- | --- |
| `GET` | `/api/candidates` | `page`, `perPage`, `search`, `stage`, `source`, `jobId` |
| `POST` | `/api/candidates` | Create |
| `GET` | `/api/candidates/:id` | **Full profile**: record, applications, notes, resume, pipeline rail, platform donut |
| `PATCH` | `/api/candidates/:id` | Update |
| `DELETE` | `/api/candidates/:id` | Delete |
| `GET` | `/api/candidates/:id/jobs` | Associated job openings |
| `GET` `POST` | `/api/candidates/:id/notes` | Read / add notes |
| `GET` | `/api/candidates/:id/attachments` | Attachment list |
| `GET` | `/api/candidates/:id/attachments/:attachmentId` | **Streams the file** with the OAuth header attached server-side |
| `POST` | `/api/candidates/stage` | Change Status — `{candidateIds, stage, jobIds?, comments?}` |
| `POST` | `/api/candidates/associate` | Associate — `{candidateIds, jobIds, comments?}` |

### Jobs

| Method | Path | |
| --- | --- | --- |
| `GET` | `/api/jobs` | `page`, `perPage`, `search`, `status` |
| `POST` | `/api/jobs` | Create |
| `GET` | `/api/jobs/:id` | **Full overview**: record, funnel, donut, source table, recent applications |
| `PATCH` `DELETE` | `/api/jobs/:id` | Update / delete |
| `GET` | `/api/jobs/:id/candidates` | Associated candidates, filterable by `stage` |
| `GET` | `/api/jobs/:id/notes` | Notes |

### Dashboard & metadata

| Method | Path | |
| --- | --- | --- |
| `GET` | `/api/dashboard?days=30` | Every metric on the Dashboard, Candidates and Jobs screens |
| `GET` | `/api/meta/filters` | Stage / status / platform options built from the org's real picklists |
| `GET` | `/api/meta/modules` | Module metadata |
| `GET` | `/api/meta/fields/:module` | Field metadata, including picklist values |
| `GET` | `/api/health` | Liveness + Zoho connection state |

---

## How it is put together

```
src/
├── config/          env parsing; decides demo vs live
├── zoho/
│   ├── dc.js            data-centre → accounts + API domains
│   ├── oauth.js         authorize / exchange / refresh / revoke
│   ├── token-store.js   refresh token persisted at 0600, atomic writes
│   ├── client.js        THE door to Zoho: auth, concurrency, retries, errors
│   ├── criteria.js      search-criteria builder (escaping + 10-condition cap)
│   └── modules.js       module API names
├── domain/          the translation layer: stages, sources, fields, formatting
├── mappers/         Zoho record → the shape a screen renders
├── services/        candidates, jobs, analytics, metadata, attachments
├── routes/          HTTP surface, one file per resource
├── middleware/      validation (zod), error translation
└── demo/            in-memory Zoho stand-in, swapped in below the client
```

**Everything goes through `zohoRequest`.** Auth headers, token refresh, the
concurrency semaphore, retry/backoff and error translation live there and
nowhere else, so a service is just a description of what to fetch.

### Three things worth knowing

**Token refreshes are single-flighted.** Zoho caps refresh tokens at five per
minute. Without coalescing, a burst of parallel requests after expiry would each
mint a token and lock the whole app out for the rest of the minute.

**Aggregation is bounded and cached.** Recruit reports `more_records`, never a
total, and has no count endpoint. `ANALYTICS_MAX_RECORDS` (default 1,000) caps
the paging; responses carry `truncated: true` when the org has more, and the UI
says so rather than presenting a partial count as complete.
`ANALYTICS_CACHE_TTL_MS` (default 60s) stops three screens from triggering three
identical fan-outs.

**Demo mode is a transport, not a mock service.** `src/demo/transport.js`
implements the documented request/response shapes — pagination `info`,
write-result arrays, error codes, even a criteria parser — and plugs in beneath
`zohoRequest`. Every line of mapping, criteria-building and aggregation code
above it is the same code that runs against a live org.

### Adapting to your org's schema

Zoho orgs rename picklist values and add custom fields. Three env vars cover it
without touching code:

```bash
ZOHO_STAGE_MAP={"Tech Round":"Interview","Culture Fit":"Interview"}
ZOHO_STAGE_WRITE_MAP={"Interview":"Tech Round"}
ZOHO_JOB_STATUS_MAP={"Sourcing":"Active"}
```

For fields, `src/domain/fields.js` reads through alias lists, so a differing
schema degrades to a missing value rather than a broken screen. Use
`GET /api/meta/fields/Candidates` to see what your org actually exposes.

---

## Notes on limits

Recruit bills API **credits** (5,000/day on Free up to 1,000,000 on Enterprise)
and enforces **concurrency** rather than a per-minute rate. `ZOHO_MAX_CONCURRENCY`
(default 8) keeps the local queue under the org ceiling; inserts and updates cost
one credit per ten records, and the client caps writes at Zoho's documented 100
records per call.
