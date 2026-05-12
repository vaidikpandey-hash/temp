# Tuning knobs, thresholds, magic numbers

> Every number in the code that "could have been something else." Each entry has a default, a rationale, and a link to where it's consumed.

Last reviewed: 2026-05

## AI pipeline

### Model

| Knob | Default | Rationale | Where |
|---|---|---|---|
| AI model | `google/gemini-2.5-flash` | Fast, cheap, multimodal. Quality has been acceptable on test fixtures. Pro variant ~2× cost and latency. | [process-document/index.ts:163](../../supabase/functions/process-document/index.ts#L163), [ai-reviewer-assist/index.ts:104](../../supabase/functions/ai-reviewer-assist/index.ts#L104) |
| `max_tokens` (process-document) | `4096` | Enough for full OCR + extracted fields JSON; no documents have been observed to overflow. Raise if you start truncating receipts with long line-items. | [process-document/index.ts:179](../../supabase/functions/process-document/index.ts#L179) |
| `max_tokens` (ai-reviewer-assist) | _unset_ (provider default) | Recommendation is short — no need to cap. | [ai-reviewer-assist/index.ts:103](../../supabase/functions/ai-reviewer-assist/index.ts#L103) |

### Review-priority thresholds

Set in `process-document` after each extraction. Used by the Documents list to sort the reviewer queue.

| Condition | Result |
|---|---|
| `overall_confidence < 70` OR any quality flag | `high` |
| `overall_confidence < 85` | `medium` |
| else | `low` |
| any validation rule `FAIL` | upgrades to `high` |
| any validation rule `WARN` AND current is `low` | upgrades to `medium` |

(see [process-document/index.ts:218-302](../../supabase/functions/process-document/index.ts#L218-L302))

70 / 85 were chosen by eyeballing test-fixture outputs — they're not statistically derived. Re-evaluate once you have ground-truth labels.

## Validation rules

| Rule | Threshold | Why | Where |
|---|---|---|---|
| `date_freshness` | `≤ 60 days` since `statement_date` | Texas ESA program requires recent proof-of-residency. 60 days matches the policy wording. | [process-document/index.ts:258](../../supabase/functions/process-document/index.ts#L258) |
| `expiration_check` | `expiration_date > today` | A document is valid if not yet expired. No grace period. | [process-document/index.ts:440](../../supabase/functions/process-document/index.ts#L440) |
| `name_match` | exact normalized match, OR ≥2 shared tokens, OR (single-token name fully matched) | Handles middle-name omissions, hyphenated names, capitalization. Rejects unrelated names. | [process-document/index.ts:372](../../supabase/functions/process-document/index.ts#L372) |
| `address_match` | substring match either direction OR ≥3 shared tokens (length >2) | Normalizes street-type abbreviations (`STREET→ST` etc.). 3 tokens × >2 chars filters out "TX" + "USA" coincidences. | [process-document/index.ts:393](../../supabase/functions/process-document/index.ts#L393) |
| `notary_required` | `extracted.notary_present === true` | Affidavits of residency must be notarized. Detection is heuristic — if it misses, reviewer overrides. | [process-document/index.ts:283](../../supabase/functions/process-document/index.ts#L283) |

## Storage

| Knob | Default | Why | Where |
|---|---|---|---|
| Bucket file-size limit | 50 MB | Most scanned documents fit. Some multi-page PDFs may push close — raise if you start seeing rejects. | [migration L50](../../supabase/migrations/20260106044913_6a149fd1-3b82-4bb4-9328-0c7b11d11ce9.sql#L50) |
| Mime allowlist | `application/pdf`, `image/jpeg`, `image/png`, `image/webp`, `image/tiff` | Covers every input we've seen. Reject everything else at the bucket level so weird files don't reach the AI. | [migration L51](../../supabase/migrations/20260106044913_6a149fd1-3b82-4bb4-9328-0c7b11d11ce9.sql#L51) |

## Sampling

| Knob | Default | Why | Where |
|---|---|---|---|
| Audit sample percentage | `10.00` | Matches statute. Encoded as both an `audit_batches.sample_percentage` default and a hardcoded `0.1` in the batch-creation logic. | migration L42, [AuditSampling.tsx:166](../../src/pages/AuditSampling.tsx#L166) |
| Population window | last 90 days | Default when creating a batch through the UI. The DB allows any range. | [AuditSampling.tsx:174](../../src/pages/AuditSampling.tsx#L174) |

⚠️ The "random" selection is `.limit(sampleSize)` with no `.order()` — it's not random in practice. Fix before this batch is used for a real audit.

## Frontend

| Knob | Default | Why | Where |
|---|---|---|---|
| Dashboard refresh interval | 30 s | Reviewers expect counts to feel live without being noisy. | [Dashboard.tsx:61](../../src/pages/Dashboard.tsx#L61) |
| Min password length | 6 chars | Supabase default. Bump if you ever ship to real users. | [Auth.tsx:38](../../src/pages/Auth.tsx#L38) |
| Sidebar widths | `w-16` collapsed / `w-64` expanded | Standard shadcn-ish dimensions. | [Sidebar.tsx:80](../../src/components/layout/Sidebar.tsx#L80) |
| Sidebar badge counts | `47` (Applications), `23` (Document Review) | **Hardcoded placeholders** — not live counts. Wire these up to `getDashboardMetrics()` before pilot. | [Sidebar.tsx:30](../../src/components/layout/Sidebar.tsx#L30) |

## TanStack Query

| Knob | Default | Why | Where |
|---|---|---|---|
| `staleTime`, `cacheTime`, retry | provider defaults | The `QueryClient` is created with `new QueryClient()` — no overrides. Most pages don't use it. Set explicitly if you start relying on cache invalidation. | [App.tsx:23](../../src/App.tsx#L23) |

## Auth

| Knob | Default | Why | Where |
|---|---|---|---|
| Session persistence | `localStorage` | Survives page reloads. | [client.ts:16](../../src/integrations/supabase/client.ts#L16) |
| `persistSession` | `true` |  | same |
| `autoRefreshToken` | `true` | Refreshes silently before expiry. | same |
| Sign-up redirect | `${window.location.origin}/` | Confirmation-email link lands on the dashboard. | [useAuth.tsx:51](../../src/hooks/useAuth.tsx#L51) |
