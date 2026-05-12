# Guardian Ledger — BuzzSB2 Audit Desk

> AI-assisted compliance review tool for the Texas SB2 Education Savings Account (ESA) program.

Reviewers in the Education Audit Office (EAO) triage two streams of evidence — **application documents** (proof of residency, identity, eligibility) and **reimbursement transactions** (receipts from schools, tutors, vendors). Every upload runs through the same pipeline: **vision OCR → classification → field extraction → deterministic validation rules → AI reviewer-assist → human accept / reject / needs-info**. The AI never auto-decides; every reviewer decision is snapshotted into an append-only audit trail.

**Status:** internal demo / pre-pilot. RLS is intentionally permissive (`USING (true)`) and edge functions are anonymously callable (`verify_jwt = false`) so the demo works without per-user provisioning. Do **not** point this build at real applicant data without first executing the reversal plan in [docs/decisions/0004-permissive-rls-demo.md](docs/decisions/0004-permissive-rls-demo.md).

---

## Quick links

- **Visual docs viewer:** open [`docs.html`](docs.html) in a browser — single-page tour with rendered Mermaid diagrams.
- **Layered docs (Markdown):** [docs/README.md](docs/README.md) → [architecture](docs/architecture.md) → [components/](docs/components/) → [reference/](docs/reference/) → [decisions/](docs/decisions/).

## Tech stack

- **Frontend** — Vite + React 18 + TypeScript, Tailwind + shadcn/ui (Radix), React Router 6, TanStack Query, react-hook-form + zod, recharts.
- **Backend** — Supabase: Postgres + Auth + Storage + Deno Edge Functions.
- **AI** — Lovable AI Gateway routing to `google/gemini-2.5-flash` for vision OCR + structured extraction and for reviewer-assist narrative. One secret (`LOVABLE_API_KEY`) on the edge runtime; the browser never holds it.
- **Local dev** — Bundled Supabase CLI at `.bin/supabase.exe` runs the Postgres (54322) + API (54321) + Studio (54323) + Inbucket (54324) Docker stack. Vite on 8080.

## Run it locally

Prerequisites: Docker Desktop, Node 18+ (or Bun), the bundled Supabase CLI at `.bin/supabase.exe`.

```sh
# 1. Bring up Postgres + Auth + Storage + Edge Functions
./.bin/supabase.exe start

# 2. Install JS deps
npm install

# 3. Start Vite
npm run dev                     # http://localhost:8080
```

Two Claude Code slash-commands wrap this — [/start-server](.claude/commands/start-server.md) and [/restart-server](.claude/commands/restart-server.md).

Set the one required secret before the AI pipeline works:

```sh
supabase secrets set LOVABLE_API_KEY=lov_xxxxxxxxxxxxxxxx
```

`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` have local-dev fallbacks, so an empty `.env` works against the local stack. Full env list: [docs/reference/environment.md](docs/reference/environment.md).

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

## How the hot path works

1. Reviewer uploads a document. The browser puts the file in the `documents` bucket and inserts a row.
2. The browser invokes the `process-document` edge function, which calls Gemini Flash for OCR + classification + field extraction.
3. The edge function runs deterministic validation rules (name match against the application, address match, date freshness ≤60 days, ID expiration, notary required for affidavits) and updates the row.
4. Reviewer opens the document-review screen. The browser also calls `ai-reviewer-assist`, which produces a recommendation (`LIKELY_ACCEPTABLE` / `LIKELY_REJECT` / `NEEDS_REVIEW`) and a draft audit note.
5. Reviewer accepts / rejects / asks for more info. The decision is snapshotted into `document_decisions` along with the AI output and validation results the reviewer saw. The application's status is recomputed from all its documents + transactions.

Diagram and step-by-step in [docs/architecture.md](docs/architecture.md#data-flow--uploading-and-reviewing-a-document) (or open `docs.html` for the rendered version).

## Things to know before you change something

- The SPA — not a worker queue — orchestrates the AI call. If a tab closes mid-processing, the document is stuck at `processing_status='processing'`. There is no reaper.
- Sidebar badge counts (`47`, `23`) are **hardcoded placeholders**, not live counts. See [src/components/layout/Sidebar.tsx#L30](src/components/layout/Sidebar.tsx#L30).
- The "10% random" audit selection is currently `.limit(sampleSize)` with no `ORDER BY random()` — deterministic, not random. Fix before any real audit.
- `total_transactions` and `total_amount` on `providers` are snapshots set at seed time, not live aggregates.
- RLS is enabled on every table but every policy is `USING (true)` for both `authenticated` and `anon`. Reverse before pilot.
- Edge functions are anonymously callable (`verify_jwt = false`).
- React Query is wired up but most pages still do `useEffect` + `useState` + direct `supabase.from(...)`. Prefer `useQuery` in new code.

Full list: [docs/architecture.md#known-gaps](docs/architecture.md#known-gaps-read-before-changing-things).

## License

Internal — BuzzClan. Not for redistribution.
