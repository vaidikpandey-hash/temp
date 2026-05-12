# Audit Sampling

> Statutory random-sample audits. SB2 requires the office to audit a percentage of disbursed transactions; this is where batches are created and worked through.

Last reviewed: 2026-05

## Where

- Page: [src/pages/AuditSampling.tsx](../../src/pages/AuditSampling.tsx)
- Tables: `audit_batches`, `transactions` (`audit_*` columns) — see [database.md](database.md#audit_batches)

## What an audit batch is

A snapshot of a transaction population from a date range, plus a randomly selected subset to review.

Columns on `audit_batches`:

| Column | Meaning |
|---|---|
| `batch_number` | Human-readable, e.g. `AUDIT-2026-Q2-001` |
| `population_start_date` / `population_end_date` | Date window the population is drawn from |
| `region` | Filter (default `'All Regions'`) |
| `total_population` | Count of transactions in the window |
| `sample_size` | How many were picked for audit |
| `sample_percentage` | Defaults to 10% — see [AuditSampling.tsx:178](../../src/pages/AuditSampling.tsx#L178) |
| `random_seed` | The seed used for reproducibility (currently `seed-${Date.now()}`) |
| `status` | `pending` / `in_progress` / `completed` |

## Creating a batch

`handleNewBatch()` in [AuditSampling.tsx:158](../../src/pages/AuditSampling.tsx#L158):

1. Counts all transactions (`select * count exact head true`) — that's the population.
2. `sampleSize = ceil(population × 0.1)` — fixed 10%.
3. Builds a batch number: `AUDIT-{year}-Q{quarter}-{seq}`.
4. Inserts the batch row with `population_start_date = today − 90 days` and `population_end_date = today`.
5. Selects `sampleSize` transactions with `.select('id').limit(sampleSize)` and updates each one's `audit_status` to `selected_for_audit` plus `audit_batch_id`.

**Caveats today** (worth knowing before you trust this for a real audit):

- The "random" pick is `.limit(sampleSize)` with no `.order()` — Postgres returns rows in implementation-defined order, *not* random order. Replace with `order by random()` plus the stored seed when this goes near a real auditor.
- `total_population` is "all transactions", not "transactions in the date window". The window stored on the batch is informational only at present.
- `region` filter exists on the table but the UI hardcodes "All Regions".

## Working a batch

The page lists batches in the left column, the selected batch's transactions in the right column. Each transaction shows its audit status (`selected_for_audit` → `audited`) and any findings.

Clicking a transaction opens a detail dialog with the receipt + extracted fields. The auditor records findings (free-text JSON today, lives in `audit_findings`). When done, set `audit_status='audited'` and `audited_by`/`audited_at`.

## Export

The "Export" button toasts "Export started" and does nothing else — there's no real export flow yet. ([AuditSampling.tsx:213](../../src/pages/AuditSampling.tsx#L213).) Implementing this is the most-requested follow-up.
