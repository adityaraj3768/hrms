# HR Recruiter — Kinetic Talent

A recruitment ATS: React + Vite + Tailwind v4 frontend built from the Stitch
project **Simplified Recruitment Dashboard** (`projects/8123677273715035784`),
backed by an Express server that talks to **Zoho Recruit APIv2**.

| Route                 | Screen                           | Data source                             |
| --------------------- | -------------------------------- | --------------------------------------- |
| `#/dashboard`         | Dashboard                        | `GET /api/dashboard`                    |
| `#/candidates`        | Candidates                       | `GET /api/candidates`                   |
| `#/jobs`              | Jobs                             | `GET /api/jobs`                         |
| `#/job-detail/:id`    | Job Detail                       | `GET /api/jobs/:id`                     |
| `#/candidate-profile/:id` | Candidate Profile            | `GET /api/candidates/:id`               |

## Getting started

Two processes. In separate terminals:

```bash
# 1. backend — http://localhost:4000
cd backend
npm install
cp .env.example .env     # optional: works without it, see below
npm run dev

# 2. frontend — http://localhost:5173
npm install
npm run dev
```

The Vite dev server proxies `/api` to port 4000, so there is no CORS to
configure and the resume download works from a plain link.

**It runs before you have Zoho credentials.** With none configured the backend
starts in demo mode and serves a deterministic in-memory dataset through the
same mappers the live path uses. Fill in `backend/.env` and restart to switch
to a real org — see [`backend/README.md`](backend/README.md) for the OAuth
walkthrough and troubleshooting table.

```bash
npm run build            # frontend production build
npm run lint             # oxlint, frontend
cd backend && npm run doctor    # verify the Zoho connection
```

## Layout

```
design/
├── DESIGN_SYSTEM.md          tokens, hierarchy, page mapping, inconsistencies
└── stitch/                   the five source renders + generated markup

src/                          frontend
├── index.css                 @theme — every design token lives here
├── router.jsx                hash router; carries the record id (#/jobs/123)
├── lib/api.js                the only place the app calls the backend
├── lib/use-query.js          fetch/mutate hooks: abort, stale-guard, debounce
├── data/index.js             static UI config only — no records
├── components/               AppShell, Sidebar, Header + the UI kit
└── pages/                    the five screens

backend/                      Express ↔ Zoho Recruit APIv2
└── src/{config,zoho,domain,mappers,services,routes,middleware,demo}
```

## How the two halves meet

**The backend speaks the UI's vocabulary, not Zoho's.** Stages arrive as
`Shortlisted`, not `Qualified`; dates arrive pre-formatted as `14 May 2025` and
`10:30 AM` alongside their ISO twins. Components contain no translation logic
and no second date formatter.

**Zoho credentials never reach the browser.** The refresh token lives on the
server; resume PDFs are streamed through `/api/candidates/:id/attachments/:id`
rather than linked directly, because Zoho's file URLs need an `Authorization`
header a browser cannot send.

**Counts are honest about being counts.** Recruit exposes no aggregation
endpoint and never reports a grand total, so the backend pages records itself
within a bounded sample and the UI reflects that: pagination advances as you
walk rather than claiming a page count it cannot know, and a notice appears when
the sample was capped.

### Three rules

1. **No hardcoded visual values.** Colours, type, spacing, radius and shadow all
   come from the `@theme` block in `src/index.css`.
2. **No duplicate components.** If two screens show the same pattern, they use
   the same component with different props — not two implementations.
3. **No fabricated data.** A screen shows what the API returned. Where the
   design implies a figure Zoho does not record — per-stage timestamps, for
   instance — the muted `–` placeholder the design already specifies is used
   instead of a plausible-looking invention.

**Read [`design/DESIGN_SYSTEM.md`](design/DESIGN_SYSTEM.md) before changing any
styling.** It records the token set, which Stitch screens disagreed with each
other, and how each disagreement was resolved.

### One Tailwind gotcha

The theme defines named spacing tokens (`xs`, `sm`, `md`, `lg`, `xl`) because the
Stitch markup uses `px-lg` / `py-md` / `gap-xl`. Those names also feed Tailwind's
sizing scale, so **`max-w-xl` resolves to 32px, not 36rem**. Use the numeric
scale (`max-w-144`) or an arbitrary value for widths and heights.

## Stitch MCP

`.mcp.json` configures the Stitch MCP server for this project. It reads
`STITCH_API_KEY` from the environment and falls back to the key currently in
`.claude/settings.json`.

> **Note:** neither `.mcp.json` nor `.claude/settings.json` is gitignored, so the
> API key would be committed. Set `STITCH_API_KEY` in your environment and remove
> the literal fallback, or add both paths to `.gitignore`.
>
> `backend/.env` and `backend/.zoho-tokens.json` *are* gitignored — the Zoho
> refresh token in the latter grants permanent org-wide access.
