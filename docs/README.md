# Guardian Ledger — BuzzSB2 Audit Desk

> AI-assisted compliance audit platform for the Texas SB2 Education Savings Account (ESA) program.

Reviewers in the Education Audit Office (EAO) use Guardian Ledger to triage two streams of evidence: **application documents** (proof of residency, identity, eligibility) and **reimbursement transactions** (receipts from schools, tutors, curriculum vendors). Every upload is run through a vision-OCR + classification + structured-extraction pipeline, scored against a small set of validation rules, and shown to a reviewer alongside an AI-drafted recommendation. The reviewer decides — accept, reject, or needs-info. The AI never auto-decides, and every decision is snapshotted into an append-only audit trail.

**Status:** internal demo / pre-pilot. RLS is intentionally permissive and edge functions are unauthenticated to keep the demo frictionless. Do **not** point this build at real applicant data without first executing the reversal plan in [decisions/0004-permissive-rls-demo.md](decisions/0004-permissive-rls-demo.md).

Last reviewed: 2026-05

---

## What it does

| Capability | Where it lives |
|---|---|
| Application intake, list, filter, status rollup | [components/applications.md](components/applications.md) |
| Document upload, classification, field extraction, validation rules | [components/document-review.md](components/document-review.md), [components/documents.md](components/documents.md) |
| Reimbursement transaction review (same pipeline, applied to receipts) | [components/transactions.md](components/transactions.md) |
| Statutory 10% random-sample audit batches | [components/audit-sampling.md](components/audit-sampling.md) |
| Provider compliance tracking (schools, vendors, tutors) | [components/providers.md](components/providers.md) |
| Dashboard auto-refreshing KPIs + KPI reports | [components/dashboard.md](components/dashboard.md), [components/reports.md](components/reports.md) |
| Append-only audit trail of every decision and rollup | [components/database.md](components/database.md#audit_log) |
| Two AI edge functions (extract + reviewer-assist) | [components/edge-functions.md](components/edge-functions.md) |

## Tech stack

- **Frontend.** Vite + React 18 + TypeScript, Tailwind + shadcn/ui (Radix primitives), React Router 6, TanStack Query (set up but lightly used), react-hook-form + zod, recharts.
- **Backend.** Supabase — Postgres + Auth + Storage + Edge Functions (Deno).
- **AI.** Lovable AI Gateway, currently routing to `google/gemini-2.5-flash` for vision OCR + structured extraction and for the reviewer-assist narrative. One secret (`LOVABLE_API_KEY`) on the edge runtime; the browser never holds it.
- **Local dev.** Bundled Supabase CLI at `.bin/supabase.exe` brings up the Postgres (`54322`) + API (`54321`) + Studio (`54323`) + Inbucket (`54324`) Docker stack. Vite runs on `8080`.

## 60-second tour

```
src/
├── main.tsx · App.tsx          Mount React, wire providers, declare routes
├── pages/                      One file per route — Dashboard, Applications, DocumentReview, …
├── components/
│   ├── layout/                 Sidebar + Header + MainLayout shell, ProtectedRoute
│   ├── dashboard/              Metric tiles, charts, recent activity
│   ├── document-review/        Document viewer + AI panels + rules sidebar
│   ├── transactions/           Receipt review panel
│   └── ui/                     shadcn/ui primitives (regenerated, not hand-edited)
├── hooks/useAuth.tsx           Supabase auth context
├── services/                   Thin API layer over the Supabase client
│   ├── documentService.ts          upload, processDocument, recordDecision, fetchDocuments
│   └── applicationWorkflowService  status rollup + dashboard metrics
├── integrations/supabase/      Generated client + Database types
├── types/index.ts              Domain types (Application, Document, Transaction, …)
└── data/mockData.ts            Legacy scaffolding — not the source of truth

supabase/
├── config.toml                 Edge function settings (verify_jwt = false for demo)
├── functions/
│   ├── process-document/       Vision OCR → classify → extract → validate (writes to DB)
│   ├── ai-reviewer-assist/     Narrative summary + recommendation (no DB writes)
│   └── seed-*                  Three demo data seeders (remove before pilot)
└── migrations/                 Schema + RLS, four files
```

## Run it locally

Prerequisites: Docker Desktop, Node 18+ (or Bun), the bundled Supabase CLI at `.bin/supabase.exe`.

```sh
# 1. Bring up Postgres + Auth + Storage + Edge Functions
./.bin/supabase.exe start

# 2. Install JS deps (bun.lock and package-lock.json both exist; either works)
npm install

# 3. Start Vite
npm run dev                     # http://localhost:8080
```

Two Claude Code slash-commands wrap this — [/start-server](../.claude/commands/start-server.md) and [/restart-server](../.claude/commands/restart-server.md).

You need to provide one secret before the AI pipeline works:

```sh
supabase secrets set LOVABLE_API_KEY=lov_xxxxxxxxxxxxxxxx
```

`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` have local-dev fallbacks so an empty `.env` works against the local stack. See [reference/environment.md](reference/environment.md) for the full list.

## How the hot path works

1. Reviewer uploads a document. The browser puts the file in the `documents` bucket and inserts a row.
2. The browser invokes the `process-document` edge function, which calls Gemini Flash for OCR + classification + field extraction.
3. The edge function runs deterministic validation rules (name match against the application, address match, date freshness ≤60 days, ID expiration, notary required for affidavits), then updates the row.
4. Reviewer opens the document-review screen. The browser also calls `ai-reviewer-assist`, which produces a recommendation (`LIKELY_ACCEPTABLE` / `LIKELY_REJECT` / `NEEDS_REVIEW`) and a draft audit note.
5. Reviewer accepts / rejects / asks for more info. The decision is snapshotted into `document_decisions` along with the AI output and validation results the reviewer saw. The application's status is recomputed from all its documents + transactions.

Diagram and step-by-step in [architecture.md](architecture.md#data-flow--uploading-and-reviewing-a-document).

## Things to know before you change something

These came out of the deep dive — they're not obvious from reading individual files:

- The SPA, not a worker queue, orchestrates the AI call. If a tab closes mid-processing, the document is stuck at `processing_status='processing'`. There is no reaper.
- Sidebar badge counts (`47`, `23`) are **hardcoded placeholders**, not live counts. See [Sidebar.tsx:30](../src/components/layout/Sidebar.tsx#L30).
- The "10% random" audit selection is currently `.limit(sampleSize)` with no `ORDER BY random()` — it's deterministic but not random. Fix this before any real audit.
- `total_transactions` and `total_amount` on `providers` are snapshots set at seed time, not live aggregates.
- RLS is enabled on every table but every policy is `USING (true)` for both `authenticated` and `anon`. Reverse before pilot.
- Edge functions are anonymously callable (`verify_jwt = false` for all of them).
- React Query is wired up but most pages still do `useEffect` + `useState` + direct `supabase.from(...)`. Prefer `useQuery` in new code.

The full list is in [architecture.md#known-gaps](architecture.md#known-gaps-read-before-changing-things).

## Read next

| If you're… | Go to |
|---|---|
| New to this codebase | [architecture.md](architecture.md) — 10 min with diagrams |
| Working on a feature | [components/](components/) — one doc per area |
| Tuning, debugging, operating | [reference/](reference/) — every config, default, threshold |
| Wondering why X is built that way | [decisions/](decisions/) — four short ADRs |

## How to keep this current

- Touching the schema? Update [components/database.md](components/database.md) and [reference/database-schema.md](reference/database-schema.md) in the same PR. Don't forget to regenerate `src/integrations/supabase/types.ts`.
- Touching an edge function? Update [components/edge-functions.md](components/edge-functions.md) and any affected thresholds in [reference/tuning.md](reference/tuning.md).
- Adding a route? New row in [components/frontend-app.md](components/frontend-app.md#routes), a stub doc in `components/`, a `NavItem` in `Sidebar.tsx`.
- Every doc has a `Last reviewed: YYYY-MM` near the top. Bump it on any non-trivial edit so future readers can gauge staleness.
