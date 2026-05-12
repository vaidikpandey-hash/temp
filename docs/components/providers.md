# Providers

> Schools, curriculum vendors, tutors, therapists — the entities that can be paid out of an ESA account. The audit office tracks their compliance status.

Last reviewed: 2026-05

## Where

- Page: [src/pages/Providers.tsx](../../src/pages/Providers.tsx)
- Seeder: [supabase/functions/seed-providers/index.ts](../../supabase/functions/seed-providers/index.ts)
- Table: `providers` (see [database.md](database.md#providers))

## Row shape

```ts
{
  name, type, status,
  address_*, contact_email, contact_phone, website,
  accreditation_status, accreditation_expiry, last_audit_date,
  compliance_checklist,   // JSONB array of { id, requirement, status, verified_at }
  total_transactions, total_amount,
}
```

`status`: one of `active | suspended | pending_review | inactive` ([Providers.tsx:50](../../src/pages/Providers.tsx#L50)).

## What the page shows

Provider cards with status badge, accreditation chip, last-audit date, and rolled-up totals. Clicking a card opens a dialog with the full compliance checklist (a list of requirements + verified-when timestamps).

Checklist items in `compliance_checklist` are not modeled as a relational table — they're a JSONB array. This was fine when the requirements were a fixed shortlist; if the policy team ever wants to query "all providers missing requirement X", promote to a real table.

## How providers get into the system

- **Demo:** `seed-providers` inserts four fixtures (Heritage Academy of Texas, Texas Educational Supply Co, …) — see the array at [seed-providers/index.ts:9](../../supabase/functions/seed-providers/index.ts#L9).
- **Production path:** TBD. The intent is that providers register through a separate portal that's not in this repo.

## Totals

`total_transactions` and `total_amount` are stored directly on the row. They are **not** automatically derived from `transactions` — they were set at seed time and won't update when a real transaction is approved. Adding a trigger or a periodic recompute is open work.
