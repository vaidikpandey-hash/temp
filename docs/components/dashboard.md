# Dashboard

> Landing page for reviewers. Aggregates counts across applications / documents / transactions / providers and shows the AI pipeline at a glance.

Last reviewed: 2026-05

## Where

- Page: [src/pages/Dashboard.tsx](../../src/pages/Dashboard.tsx)
- Tiles & charts: [src/components/dashboard/](../../src/components/dashboard/)
  - `MetricTile.tsx` — single KPI card
  - `RecentActivity.tsx` — live activity feed
  - `StatusChart.tsx` / `TrendChart.tsx` — recharts visualizations
- Backing query: `getDashboardMetrics()` in [src/services/applicationWorkflowService.ts:120](../../src/services/applicationWorkflowService.ts#L120)

## What it shows

Three rows:

1. **Application status grid** — counts in five buckets: pending review, under review, audit passed (approved), audit failed (denied), needs info.
2. **Primary tiles** — pending applications, documents for AI review, pending transactions, pending provider evidence. Each tile is clickable and navigates to the corresponding list page.
3. **Secondary tiles** — denial rate, documents accepted/rejected, transactions under review.

Plus charts (StatusChart, TrendChart) and a Recent Activity feed.

## Auto-refresh

```tsx
useEffect(() => {
  fetchMetrics();
  const interval = setInterval(fetchMetrics, 30000);
  return () => clearInterval(interval);
}, []);
```

A `setInterval` re-pulls every 30 seconds — see [Dashboard.tsx:58-63](../../src/pages/Dashboard.tsx#L58-L63). If you change the cadence, also update the "Refresh" badge wording. This polls four tables on every tick; if it ever becomes a load problem, move to a Postgres `LISTEN` channel or a TanStack Query subscription.

## Where the numbers come from

`getDashboardMetrics()` does four full-table `select` calls (no aggregates):

```ts
const { data: applications } = await supabase.from('applications').select('status');
const { data: documents }    = await supabase.from('documents').select('status, processing_status');
const { data: transactions } = await supabase.from('transactions').select('status');
const { data: providers }    = await supabase.from('providers').select('status');
```

Then counts in JavaScript. This is fine at demo scale; if the dataset grows past tens of thousands of rows, push the aggregation into a SQL view or RPC.

**Denial rate calc** ([applicationWorkflowService.ts:175](../../src/services/applicationWorkflowService.ts#L175)): `denied / (approved + denied)`, rounded to one decimal. If nothing is decided yet, returns `0`.

## States the user sees

- `loading && !metrics` → centered spinner.
- `!loading && !metrics` → falls back to all-zero values (the service returns `null` on failure).
- Numbers always shown alongside `Last updated:` time.
