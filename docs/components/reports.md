# Reports

> Operational and statutory reporting. KPIs, trends, breakdowns by region / category / status. Read-only — no decisions are recorded here.

Last reviewed: 2026-05

## Where

- Page: [src/pages/Reports.tsx](../../src/pages/Reports.tsx) (largest page in the app, ~875 lines)

## What it shows

The page is organized into tabs (via shadcn `Tabs`). Top-level groupings include:

- **Overview** — total applications, approved/denied/pending counts, denial rate, total amount disbursed.
- **Trends** — area charts over time for new applications, decisions, transaction volume.
- **By category** — expense category breakdown (pie + bar via recharts).
- **By region** — application + transaction counts grouped by region.
- **Compliance / audit** — denial reasons, audit batch summaries, finding counts.

(Exact tab structure may evolve — the page is the source of truth for what's actually rendered.)

## Data

Same approach as the dashboard: bulk-`select` from `applications`, `documents`, `transactions`, `providers`, `audit_batches`, then aggregate in JavaScript. No views or RPCs.

## Charts

Uses [recharts](https://recharts.org/) — `BarChart`, `PieChart`, `AreaChart`. Color tokens come from the Tailwind theme (`hsl(var(--success))` etc., defined in [tailwind.config.ts](../../tailwind.config.ts#L20-L81)). When adding a new chart, prefer those tokens over hex literals so dark mode and gov-style theming work.

## Export

Same caveat as Audit Sampling — export buttons currently surface a toast and don't produce a real file. Implementing PDF / CSV export is open work.
