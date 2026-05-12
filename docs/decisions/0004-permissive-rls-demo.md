# ADR-0004 — Permissive RLS for the demo build

**Status:** Accepted, temporary · **Date:** 2026-01 · **Reverse before:** any non-local deployment

## Context

The product is in demo / pre-pilot. We want stakeholders to click around without us provisioning per-user data slices, and we want the seed functions and the `/auth`-less screenshots to work.

## Decision

RLS is **enabled** on every table — but every policy is `USING (true)` for both `authenticated` and `anon`. Storage has the same shape. Edge functions have `verify_jwt = false` in [supabase/config.toml](../../supabase/config.toml).

See the policy block in the first migration ([supabase/migrations/20260106044913…](../../supabase/migrations/20260106044913_6a149fd1-3b82-4bb4-9328-0c7b11d11ce9.sql#L196)) and the anon-grants migration ([20260106050039…](../../supabase/migrations/20260106050039_bdf29a49-9cd8-44d4-8b4c-b1769f69ab6a.sql)).

## Consequences

- ✅ Demo just works; no per-user setup.
- ✅ Seeders (`seed-providers`, `seed-transactions`, `seed-test-documents`) can run from the browser.
- ❌ Anyone with the project URL + anon key can read every application, document, transaction, and audit log. This is fine for synthetic demo data only.
- ❌ Edge functions are not authenticated. Anyone can invoke them.

## Reversal plan (before pilot)

1. Replace every `USING (true)` policy with a real predicate (probably `auth.uid() = applications.assigned_to` or a role-scoped function).
2. Drop the `Allow anonymous *` policies.
3. Set `verify_jwt = true` for `process-document` and `ai-reviewer-assist`. Remove the seed functions entirely.
4. Verify the frontend still works end-to-end with a real signed-in user.

Owner of the reversal: TBD. Tracked nowhere yet — file a ticket before the next deployment.
