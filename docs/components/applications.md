# Applications

> List + filter view over the `applications` table. The application is the central object — documents and transactions hang off it.

Last reviewed: 2026-05

## Page

- [src/pages/Applications.tsx](../../src/pages/Applications.tsx)

Fetches every row from `applications` ordered by `submitted_at desc` and renders a table with:

- Application number, child name, parent name
- Status badge (six possible values, see below)
- Priority (low / medium / high / urgent — color-coded)
- Region, submitted date
- Action: "View" → opens the document review screen scoped to that application (`/document-review?app=<id>`)

Local filters: free-text search on number/child/parent, status filter, priority filter. All filtering is client-side, so the whole table is pulled on every load.

## Status values

| Value | When set | UI label |
|---|---|---|
| `submitted` | Initial intake (not currently set anywhere in code) | Submitted |
| `pending_review` | Default on insert ([migration L151](../../supabase/migrations/20260106044913_6a149fd1-3b82-4bb4-9328-0c7b11d11ce9.sql#L151)) | Pending Review |
| `under_review` | Rollup: docs/txns in progress | Under Review |
| `approved` | Rollup: all docs accepted, all txns approved | Audit Passed |
| `denied` | Rollup: any doc rejected or any txn denied | Audit Failed |
| `needs_more_info` | Rollup: any doc/txn needs more info | Needs Info |

The status is never set by hand — it's always the result of `updateApplicationStatus()` running after a document or transaction decision. See [components/services.md](services.md).

## Domain shape

The TypeScript `Application` type in [src/types/index.ts:16](../../src/types/index.ts#L16) is richer than the DB row (it includes nested documents, checklists, etc.). The page works directly with the DB row shape, not the domain type — this is the pattern across the app and a known piece of tech debt.

## Notes for changes

- Filtering moves to the server when the table grows past a few thousand rows. Add `.eq('status', …)` / `.ilike('parent_name', …)` to the Supabase query and drop the client-side `filter()`.
- No pagination currently. Add `.range(start, end)` and a page state.
- The `assigned_to` column exists ([applications.assigned_to](database.md#applications)) but the UI doesn't expose it. Wire it up before introducing per-reviewer queues.
