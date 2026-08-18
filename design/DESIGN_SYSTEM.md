# Kinetic Talent — Design System

Extracted from the Stitch project **Simplified Recruitment Dashboard**
(`projects/8123677273715035784`), which is the design authority for this UI.

Source assets live beside this file:

- `stitch/screenshots/*.jpg` — rendered screens (1600px wide)
- `stitch/generated-html/*.html` — Stitch's generated markup + `tailwind.config`

All tokens below are implemented in [`src/index.css`](../src/index.css) as a
Tailwind v4 `@theme` block, which is the v4 equivalent of the v3
`tailwind.config` the Stitch HTML ships.

---

## 1. Design tokens

### Colour — Material 3 role palette (47 roles)

Identical across all five screens. Semantic roles, not raw hues.

| Role group    | Token                        | Value     | Used for                              |
| ------------- | ---------------------------- | --------- | ------------------------------------- |
| **Primary**   | `primary`                    | `#3525cd` | Links, active nav/tab text, key values |
|               | `primary-container`          | `#4f46e5` | Primary button fill, chart series 1    |
|               | `on-primary`                 | `#ffffff` | Text on primary fills                  |
|               | `primary-fixed`              | `#e2dfff` | Active nav pill, lavender chips        |
|               | `primary-fixed-dim`          | `#c3c0ff` | Chart series 4, outlines               |
|               | `on-primary-fixed-variant`   | `#3323cc` | Active nav label                       |
| **Secondary** | `secondary`                  | `#006c49` | Positive delta text                    |
|               | `secondary-container`        | `#6cf8bb` | Success badge fill                     |
|               | `on-secondary-container`     | `#00714d` | Success badge text                     |
|               | `secondary-fixed`            | `#6ffbbe` | Success icon tile                      |
|               | `secondary-fixed-dim`        | `#4edea3` | Chart series 2                         |
| **Tertiary**  | `tertiary`                   | `#684000` | Warning badge text                     |
|               | `tertiary-fixed`             | `#ffddb8` | Warning badge / icon tile              |
|               | `tertiary-fixed-dim`         | `#ffb95f` | Chart series 3                         |
| **Error**     | `error`                      | `#ba1a1a` | Danger text, negative delta            |
|               | `error-container`            | `#ffdad6` | Danger badge fill                      |
| **Surface**   | `background` / `surface`     | `#f8f9ff` | Page + sidebar background              |
|               | `surface-container-lowest`   | `#ffffff` | Card / panel surface                   |
|               | `surface-container-low`      | `#eff4ff` | Table header, hover, inset panels      |
|               | `surface-container`          | `#e5eeff` | Neutral icon tile                      |
|               | `surface-container-high`     | `#dce9ff` | Neutral badge, skeletons, empty track  |
|               | `on-surface`                 | `#0b1c30` | Primary text                           |
|               | `on-surface-variant`         | `#464555` | Secondary text                         |
| **Outline**   | `outline`                    | `#777587` | Icon/muted text                        |
|               | `outline-variant`            | `#c7c4d8` | All borders and dividers               |

### Typography

Two families: **Hanken Grotesk** (headlines) and **Inter** (body + labels).

| Token         | Size | Line height | Weight | Tracking | Used for                       |
| ------------- | ---- | ----------- | ------ | -------- | ------------------------------ |
| `headline-xl` | 30px | 38px        | 700    | —        | Page titles, big stat values   |
| `headline-lg` | 24px | 32px        | 600    | —        | Chart totals, funnel counts    |
| `headline-md` | 20px | 28px        | 600    | —        | Card titles, brand wordmark    |
| `body-lg`     | 16px | 24px        | 400    | —        | Long-form copy                 |
| `body-md`     | 14px | 20px        | 400    | —        | Table cells, descriptions      |
| `body-sm`     | 12px | 18px        | 400    | —        | Sub-labels, captions, deltas   |
| `label-md`    | 13px | 16px        | 600    | 0.02em   | Buttons, nav, tabs, emphasis   |
| `label-sm`    | 11px | 14px        | 500    | 0.05em   | Table headers, badges, eyebrows |

### Spacing

| Token              | Value |
| ------------------ | ----- |
| `base`             | 4px   |
| `xs`               | 8px   |
| `sm`               | 12px  |
| `md`               | 16px  |
| `gutter`           | 20px  |
| `lg` / `container-padding` | 24px |
| `xl`               | 32px  |

> **Gotcha:** these named tokens also feed Tailwind's *sizing* utilities, so
> `max-w-xl` resolves to **32px**, not 36rem. Use the numeric scale
> (`max-w-144`) or an arbitrary value for widths. This is noted in `index.css`.

### Radius, shadow, component heights

| Token      | Value     | Notes                                     |
| ---------- | --------- | ----------------------------------------- |
| `rounded`  | 0.25rem   | Small inline chips                        |
| `rounded-md` | 0.375rem | Pagination, icon buttons                  |
| `rounded-lg` | 0.5rem  | Buttons, inputs, icon tiles, nav items    |
| `rounded-xl` | 0.75rem | **All cards/panels**                      |
| `rounded-full` | 9999px | Badges, avatars, pipeline nodes          |
| `shadow-sm` | Tailwind default | The only elevation in the system   |
| `topbar`   | 64px      | Header height                             |
| `sidebar`  | 240px     | Nav rail width                            |
| `control`  | 40px      | Buttons, inputs, selects                  |

---

## 2. Component hierarchy

```
App (RouterProvider)
└── AppShell
    ├── Sidebar          fixed 240px rail; off-canvas drawer < lg
    ├── Header           sticky 64px; search + utilities + optional page action
    └── main             max-w-1440 gutter, own scroll container

Shared components (src/components)
├── layout/
│   ├── AppShell
│   ├── Sidebar
│   ├── Header
│   └── PageHeader      + MetaItem, MetaLine, Breadcrumb
└── ui/
    ├── Icon            Material Symbols wrapper (the only icon source)
    ├── Button          primary | secondary | danger | ghost | link
    │   └── IconButton  square 40px utility button
    ├── Card            + CardHeader, CardBody, CardFooter
    ├── StatCard        layout: stacked | inline   + StatGrid
    ├── Badge           tone: primary|accent|success|warning|danger|neutral
    │   ├── StatusBadge resolves tone via STATUS_TONES
    │   └── StatusDot   dot + label variant
    ├── Avatar          + AvatarLabel (person cell)
    ├── SearchInput
    ├── Select          + DropdownButton
    ├── Tabs
    ├── Table           Table/THead/TBody/TR/TH/TD/Checkbox primitives
    │   ├── DataTable   column-config wrapper (selection, loading, empty)
    │   ├── TableEmpty
    │   └── Pagination
    ├── Charts          DonutChart, ChartLegend, AreaChart, PipelineBar
    ├── EmptyState
    └── Skeleton        + StatCardSkeleton, CardSkeleton

Shared logic (src/lib)
├── cn.js               class joiner
├── tokens.js           STATUS_TONES, SERIES_COLORS  (single source of truth)
└── router-context.js   context + useRouter hook

Feature pages (src/pages)
├── Dashboard
├── Candidates
├── Jobs
├── JobDetail
└── CandidateProfile
```

---

## 3. Page → component mapping

| Stitch screen                       | Page                  | Components used                                                                                                       |
| ----------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Dashboard - Kinetic Talent          | `Dashboard.jsx`       | AppShell, PageHeader, DropdownButton, StatGrid + 5× StatCard(stacked), Card/CardHeader/CardBody, DonutChart, ChartLegend, PipelineBar, DataTable, AvatarLabel, StatusBadge, AreaChart, Select, Button |
| Candidates - Kinetic Talent         | `Candidates.jsx`      | AppShell, PageHeader, Button ×2, StatGrid + 5× StatCard(inline), SearchInput, Select ×2, Card, DataTable(selectable), AvatarLabel, StatusBadge, IconButton, Pagination, TableEmpty |
| Jobs - Kinetic Talent               | `Jobs.jsx`            | AppShell, PageHeader, Button, StatGrid + 4× StatCard(inline), Tabs, SearchInput, Card, DataTable, StatusBadge, IconButton, Pagination, TableEmpty |
| Job Detail - Software Engineer      | `JobDetail.jsx`       | AppShell, PageHeader(breadcrumb + meta), MetaItem, MetaLine, StatusBadge(outline), Button ×3, Tabs, StatGrid + 5× StatCard(stacked), DonutChart, ChartLegend, PipelineFunnel, DataTable, Table primitives, CardFooter, Select, EmptyState |
| Candidate Profile - Rahul Sharma    | `CandidateProfile.jsx`| AppShell, PageHeader(breadcrumb + meta), StatusBadge, Button ×3, Card ×6, Avatar(xl), PipelineRail, DonutChart, ChartLegend, Badge(skills), Tabs, DataTable, StatusDot, Pagination, IconButton, EmptyState |

Reuse achieved: **one** Card, **one** StatCard, **one** Badge/StatusBadge, **one**
Avatar, **one** Button, **one** table primitive set, **one** Tabs, **one** donut,
**one** page-header structure — across all five screens.

---

## 4. Inconsistencies found between the Stitch screens

| # | Inconsistency | Where | Resolution |
| - | ------------- | ----- | ---------- |
| 1 | **Sidebar has 3 different navs** — 3 items (Dashboard/Jobs/Job Detail), 4 items (+Applications, Candidates), 10 items with an "OTHER" group (Candidate Profile) | all | Adopted the **10-item superset** from Candidate Profile — the most complete design Stitch produced. Nav no longer changes shape between pages. Undesigned destinations render a shared EmptyState. |
| 2 | **Badge radius differs** — `rounded-md` on Candidates/Jobs tables, `rounded-full` on Job Detail/Candidate Profile pills | 4 screens | One `Badge` with `rounded-full` everywhere; size varies (`sm`/`md`/`lg`) instead of shape. |
| 3 | **Badge padding/size differs** — `px-2 py-1 text-[11px]`, `px-2 py-1 text-xs`, `px-2.5 py-1`, `px-3 py-1` | 4 screens | Collapsed to three sizes driven by the `label-sm` type token. |
| 4 | **"Shortlisted" uses two different greens** — `bg-secondary-fixed/on-secondary-fixed-variant` (Candidates) vs `bg-secondary-container/on-secondary-container` (Candidate Profile, Jobs) | 3 screens | Standardised on `secondary-container` (2 of 3 screens). |
| 5 | **"Interview" has three colours** — purple text (Dashboard), lavender chip (Candidates), amber tile (Job Detail) | 3 screens | Standardised on the lavender chip `primary-fixed`/`primary` — the only one drawn as an actual badge. Job Detail's funnel keeps amber because there it is a *funnel stage tile*, not a status badge. |
| 6 | **StatCard has 4 layouts** — stacked `rounded-xl p-4` w/ raw `bg-blue-50`/`text-blue-600` (Dashboard), inline `rounded-lg p-4` (Candidates), inline `rounded-xl p-md` w/ 48px tile (Jobs), stacked icon+label row (Job Detail) | 4 screens | One `StatCard` with `layout="stacked"|"inline"`, `rounded-xl`, 40px tile, and token-based tones. Dashboard's raw Tailwind palette classes replaced by equivalent M3 roles. |
| 7 | **Primary button fill differs** — `bg-primary-container` hovering to `bg-primary` (Dashboard) vs `bg-primary` hovering to `bg-primary-container`/`bg-surface-tint` (Candidates, Jobs) | 3 screens | `bg-primary-container` → `hover:bg-primary` (darkens on hover, matches every screenshot at rest). |
| 8 | **Pagination active state differs** — solid `bg-primary text-on-primary` (Candidates) vs bordered `border-primary bg-primary-fixed text-primary` (Jobs, Candidate Profile) | 3 screens | Bordered lavender (2 of 3). |
| 9 | **Avatar initials differ** — 1 letter (Dashboard) vs 2 letters (Candidates, Job Detail, Candidate Profile) | 4 screens | 2 letters everywhere (3 of 4); tint derived deterministically from the name rather than hand-assigned per row. |
| 10 | **Search shortcut hint differs** — absent (Dashboard, Jobs), `Ctrl + K` (Candidates, Job Detail), `⌘K` (Candidate Profile) | all | One platform-aware chip, shown at `sm+` on every screen. |
| 11 | **Header utility cluster differs** — bell only / bell+mail / bell+mail+avatar / +Create Job | all | Full cluster everywhere; page-specific primary action passed via an `action` slot (Dashboard and Jobs still show "Create Job" in the header). |
| 12 | **Card radius drifts** between `rounded-lg` and `rounded-xl` | all | `rounded-xl` (majority). |
| 13 | **Donut legend precision differs** — whole percent (Dashboard: 43%) vs one decimal (Job Detail: 44.1%) | 3 screens | Kept both via a `precision` prop, since both readings are deliberate at their respective data scales. |
| 14 | **Applications Trend chart is visually broken** in the Dashboard source: a chain of SVG `T` commands on a 100×50 viewBox with `preserveAspectRatio="none"` overshoots the plot, rendering as clipped vertical spikes | Dashboard | Reimplemented as a monotone cubic area chart that cannot overshoot, keeping the same indigo stroke + fading fill. |
| 15 | **Undefined spacing utilities** — the markup uses `px-lg`, `py-md`, `gap-xl` etc.; these *are* defined in the config, but `border-outline-variant/50` and other opacity modifiers appear on only one screen | Dashboard | Opacity modifier dropped; all card borders use solid `outline-variant`. |
| 16 | **`fontFamily` config differs** — Candidates lists `["Inter","sans-serif"]`, others list `["Inter"]` (no fallback) | Candidates | Fallback included everywhere. |
| 17 | **Tabs container differs** — bare row (Jobs), bordered row (Job Detail), inset row (Candidate Profile) | 3 screens | One `Tabs` with a `bordered` flag; active treatment identical. |

### Not designed by Stitch (built from existing tokens only)

Loading states, empty states, focus rings, the mobile drawer, and hover states
for several controls have no Stitch design. They are composed strictly from
tokens already in the palette — no new colour, radius, or shadow was introduced.

---

## 5. Recommendations

Ordered by value. Each preserves the Stitch design language.

1. **Settle the navigation model in Stitch.** Inconsistency #1 is the only one a
   user would actually notice. Decide whether the product has 3 sections or 10,
   then re-generate the four screens that disagree so the design file and the
   code agree.
2. **Promote the status colour map into the Stitch design system.** Stitch
   supports design systems (`create_design_system` / `apply_design_system`).
   Encoding Applied/Shortlisted/Interview/Rejected/Active/Draft/Closed as named
   roles there would prevent #2–#5 recurring on the next generated screen.
3. **Pick one StatCard layout per context and name it.** The stacked/inline split
   is defensible (stacked for 5-up metric rows, inline for label-led rows), but
   it should be an explicit rule rather than per-screen drift (#6).
4. **Remove raw Tailwind palette classes from the Dashboard screen** (`bg-blue-50`,
   `text-blue-600`, `text-green-600`). They bypass the M3 token set the rest of
   the system uses (#6).
5. **Fix the Applications Trend chart in the source** (#14) so the Stitch preview
   stops showing spikes — the underlying data shape is fine, only the path
   command chain is wrong.
6. **Decide the legend precision rule** (#13) — suggest whole percent for totals
   under 1,000 and one decimal above, or simply always one decimal.
7. **Add designs for the tabs that currently 404** — Job Detail has six tabs and
   Candidate Profile five, but only one of each is designed. They currently render
   a shared placeholder.

---

## 6. Verification

- `npx vite build` — clean
- `npx oxlint` — clean
- Rendered and screenshotted all five routes at 1600px, plus 900px and 430px
- Overflow-probed at 430px: `document.scrollWidth === viewport` on every page;
  the only elements wider than the viewport are tables, the tab strip and the
  pipeline rail, each inside its own `overflow-x-auto` scroller by design
