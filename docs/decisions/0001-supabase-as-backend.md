# ADR-0001 — Supabase as the backend

**Status:** Accepted · **Date:** 2026-01

## Context

We needed Postgres + auth + object storage + a way to safely call an LLM API server-side. The team has more frontend experience than backend ops.

## Decision

Adopt Supabase as a single hosted backend. Run it locally via the Supabase CLI (Docker stack) and treat the same project shape as the eventual hosted deployment. All schema lives in [supabase/migrations/](../../supabase/migrations/) and is replayed on `supabase start`.

## Consequences

- ✅ One service to operate. RLS policies, storage buckets, and Edge Functions live in the same project.
- ✅ Generated TypeScript types ([src/integrations/supabase/types.ts](../../src/integrations/supabase/types.ts)) keep the frontend type-safe against the real schema.
- ✅ Edge Functions are the natural place for the AI key (browser never sees it).
- ⚠️ Coupled to Supabase's auth model, storage model, and Edge Function runtime (Deno). Swapping out is a real port.
- ⚠️ Local dev requires Docker — we ship the CLI binary in `.bin/` to make this less painful.
