# Architecture (Integration layer)

> How the pieces fit together. Read this if you're new to the codebase, designing a new feature, or trying to understand the boundary between the React app, Supabase, and the AI gateway.

Last reviewed: 2026-05

---

## System context

Guardian Ledger is a single-page React app talking to a Supabase backend. The Supabase project hosts Postgres, Auth, object Storage, and Deno-based Edge Functions. The Edge Functions are the only thing that talks to the external AI provider — the browser never holds the AI API key.

```mermaid
flowchart LR
    Reviewer([Reviewer / EAO staff])
    Browser[React SPA<br/>Vite + React 18]

    subgraph Supabase[Supabase Project]
        PG[(Postgres<br/>+ RLS)]
        Auth[GoTrue Auth]
        Stor[Storage<br/>'documents' bucket]
        EF1[[process-document]]
        EF2[[ai-reviewer-assist]]
        Seed[[seed-* functions]]
    end

    Gateway[Lovable AI Gateway<br/>google/gemini-2.5-flash]

    Reviewer --> Browser
    Browser <-->|signIn / session| Auth
    Browser <-->|select / insert / update<br/>via supabase-js| PG
    Browser <-->|upload / download| Stor
    Browser -->|invoke| EF1
    Browser -->|invoke| EF2
    Browser -->|invoke seeders<br/>demo only| Seed

    EF1 --> Stor
    EF1 --> Gateway
    EF1 --> PG
    EF2 --> Gateway
```

**What to look at first:** the browser is the orchestrator. It uploads to Storage, inserts a `documents` row, then *itself* invokes `process-document` and waits for the result. Edge functions are stateless workers, not a queue.

## Boundaries & contracts

| Boundary | Carried over | Contract source |
|---|---|---|
| Browser ↔ Postgres | Typed `supabase-js` queries against the generated `Database` type | [src/integrations/supabase/types.ts](../src/integrations/supabase/types.ts) (generated; regenerate after migrations) |
| Browser ↔ Storage | File uploads to the `documents` bucket; max 50 MB; mime allowlist | First migration ([supabase/migrations/20260106044913…](../supabase/migrations/20260106044913_6a149fd1-3b82-4bb4-9328-0c7b11d11ce9.sql#L45)) |
| Browser ↔ Edge function | `{ documentId, imageBase64, mimeType, applicationData }` → `ProcessingResult` (writes to DB as a side-effect) | [src/services/documentService.ts](../src/services/documentService.ts#L92) and [supabase/functions/process-document/index.ts](../supabase/functions/process-document/index.ts#L42) |
| Edge function ↔ AI Gateway | OpenAI-compatible chat-completions JSON, vision content for `process-document` | [process-document/index.ts:156](../supabase/functions/process-document/index.ts#L156) |
| Edge function ↔ Postgres | **Service-role** client, bypasses RLS — only edge functions hold this key | [process-document/index.ts:76](../supabase/functions/process-document/index.ts#L76) |

## Data flow — uploading and reviewing a document

This is the hot path. Read it once and the rest of the app makes sense.

```mermaid
sequenceDiagram
    autonumber
    actor R as Reviewer
    participant SPA as React app
    participant ST as Storage (documents)
    participant DB as Postgres
    participant PD as process-document EF
    participant AI as Lovable AI Gateway

    R->>SPA: choose file in /documents
    SPA->>ST: upload to uploads/{ts}_{name}
    SPA->>DB: INSERT into documents<br/>(status='pending_review',<br/> processing_status='pending')
    SPA->>SPA: base64-encode the file
    SPA->>PD: invoke process-document<br/>{documentId, imageBase64, mimeType, applicationData?}
    PD->>DB: UPDATE processing_status='processing'
    PD->>AI: chat.completions w/ image
    AI-->>PD: JSON { ocr_text, doc_type, extracted_fields, quality_flags, overall_confidence }
    PD->>PD: run validation rules<br/>(name match, address match,<br/> date freshness, expiration, notary)
    PD->>DB: UPDATE documents<br/>+ validation_results, review_priority,<br/>  processing_status='completed'
    PD-->>SPA: ProcessingResult summary
    SPA->>SPA: navigate to /document-review?id=…
    R->>SPA: review on /document-review
    SPA->>+EF: invoke ai-reviewer-assist<br/>(separate call, narrative + recommendation)
    EF->>AI: chat.completions (text only)
    AI-->>EF: { summary, recommendation, draft_audit_note, … }
    EF-->>-SPA: AIAssistResult
    R->>SPA: accept / reject / needs_info
    SPA->>DB: INSERT document_decisions<br/>+ UPDATE documents.status<br/>+ INSERT audit_log
    SPA->>SPA: updateApplicationStatus(appId)<br/>(rollup over all docs + txns)
    SPA->>DB: UPDATE applications.status
```

**Key things to notice:**

- The SPA — not a worker — orchestrates the AI call. If the browser tab closes mid-call, the document is left in `processing_status='processing'`. There is no retry/reaper job yet.
- `process-document` updates the row directly using a service-role key. The SPA's follow-up read sees the result via either the function's response payload or by re-querying.
- `ai-reviewer-assist` is invoked *only* on the review page, not during ingestion. It's a separate, optional call.
- Decision recording happens in three steps in one transaction-ish sequence (no actual DB transaction, just sequential awaits): write decision → update document → append audit_log → rollup application status. See [src/services/documentService.ts:198](../src/services/documentService.ts#L198).

## Application status rollup

When any document or transaction changes status, the application's status is recomputed. The rules live in `updateApplicationStatus()` ([applicationWorkflowService.ts:27](../src/services/applicationWorkflowService.ts#L27)):

```
any document rejected           → denied
any transaction denied          → denied
any document needs_more_info    → needs_more_info
any transaction under_review    → needs_more_info
all docs accepted AND all txns approved AND nothing pending → approved
anything still pending          → under_review
```

This rollup is intentionally application-side rather than a DB trigger — it lets the frontend show progress reasoning and keeps logic in one place. The trade-off is that two simultaneous decisions can race; see ADR-0003 for the human-in-the-loop rationale that makes this acceptable in practice.

## Component map

```mermaid
flowchart TB
    subgraph Routing[Routing & shell]
        App[App.tsx<br/>QueryClient + AuthProvider]
        ML[MainLayout<br/>Sidebar + Header + Outlet]
        PR[ProtectedRoute]
    end

    subgraph Pages[Pages — one per route]
        Dash[Dashboard]
        Apps[Applications]
        Docs[Documents list]
        DR[DocumentReview]
        Tx[Transactions]
        AS[AuditSampling]
        Prov[Providers]
        Rep[Reports]
        AuthP[Auth]
        Stubs[Admin / EmailIntake /<br/>BulkUpload — stubs]
    end

    subgraph Services[Services layer]
        DS[documentService.ts]
        WS[applicationWorkflowService.ts]
    end

    subgraph Integ[Integrations]
        Cli[supabase/client.ts]
        Types[supabase/types.ts<br/>generated]
    end

    subgraph EF[Edge functions]
        PD[process-document]
        AR[ai-reviewer-assist]
        SD[seed-providers /<br/>seed-transactions /<br/>seed-test-documents]
    end

    App --> PR --> ML --> Pages
    Pages --> DS --> Cli
    Pages --> WS --> Cli
    Pages -.invoke.-> EF
    Cli --> Types
    DS -.invoke.-> PD
    DS -.invoke.-> AR
```

A page either talks to Supabase directly (most do — Dashboard, Applications, Transactions, AuditSampling, Providers query `supabase` from `@/integrations/supabase/client`) or goes through a service module (`DocumentReview` uses `documentService` for upload + processing + decision recording). There's no Redux/Zustand store; React Query is set up in `App.tsx` but most pages still use plain `useState`/`useEffect` against Supabase.

## Auth model

- Email/password via Supabase Auth (`/auth` route).
- `AuthProvider` subscribes to `onAuthStateChange` and exposes `{ user, session, loading, signIn, signUp, signOut }` to the tree.
- `ProtectedRoute` redirects to `/auth` while loading-or-unauthenticated.
- **RLS is intentionally permissive for the demo:** every `documents` / `applications` / `transactions` / etc. policy is `USING (true)` for both `authenticated` and `anon`. See ADR-0004.
- Edge functions have `verify_jwt = false` (in [supabase/config.toml](../supabase/config.toml)) so the browser can invoke them anonymously. This is a demo-mode decision and must be reversed before any non-local deployment.

## Storage

One bucket, `documents`, private by default but with `anon` SELECT/INSERT policies for the demo (same caveat). 50 MB limit. Mime allowlist: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`, `image/tiff`. Files are written under `uploads/{timestamp}_{safeName}`.

## Decisions

Lightweight ADRs for the choices that are hardest to reverse:

- [0001 — Supabase as the backend](decisions/0001-supabase-as-backend.md)
- [0002 — Lovable AI Gateway for vision + extraction](decisions/0002-lovable-ai-gateway.md)
- [0003 — Human-in-the-loop, AI is advisory only](decisions/0003-human-in-the-loop.md)
- [0004 — Permissive RLS for demo](decisions/0004-permissive-rls-demo.md)

## Known gaps (read before changing things)

- **No background processing.** If the browser tab closes during `process-document`, the row is stuck in `processing_status='processing'`. No reaper.
- **No row-level access control by application or region.** Anyone authenticated can read any row.
- **`useAuth` is the only state store.** Pages re-fetch from Supabase on mount; cache invalidation is mostly manual.
- **Mock data still in `src/data/mockData.ts`** for some legacy UI. Treat as scaffolding, not source of truth.
- **The dashboard's `Applications` badge (`47`) and `Document Review` badge (`23`) in the sidebar are hardcoded** — see [src/components/layout/Sidebar.tsx](../src/components/layout/Sidebar.tsx#L30).

## Drill down

- Every box on the component map gets its own page in [components/](components/).
- Every config knob, threshold, and timeout in [reference/](reference/).
