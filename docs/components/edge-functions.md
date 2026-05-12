# Edge functions

> Server-side workers running on Supabase's Deno runtime. Two real ones for the AI pipeline; three seeders for the demo.

Last reviewed: 2026-05

All function config — including the `verify_jwt = false` setting that keeps them callable anonymously in the demo — lives in [supabase/config.toml](../../supabase/config.toml).

## `process-document`

[supabase/functions/process-document/index.ts](../../supabase/functions/process-document/index.ts) · 490 lines.

The OCR + classification + extraction + validation pipeline.

**Inputs** (POST JSON):

```ts
{ documentId: string,
  imageBase64: string,
  mimeType: string,
  applicationData?: { parent_name, child_name, address } }
```

**Side effect:** updates the `documents` row directly (using `SUPABASE_SERVICE_ROLE_KEY`).

**Output:** summary `{ success, doc_type, doc_type_confidence, overall_confidence, review_priority, validation_results, extracted_fields_count }`.

### Sequence

1. Mark the row `processing_status='processing'`.
2. Send the image to Lovable AI Gateway (`google/gemini-2.5-flash`) with two prompts: a system prompt describing the doc-type taxonomy + a user prompt with a JSON schema to fill.
3. Parse the JSON out of the response (handles ```` ```json ```` fenced blocks and bare objects).
4. Compute `review_priority` from `overall_confidence` and `quality_flags`:
   - `overall_confidence < 70` or any quality flag → `high`
   - `overall_confidence < 85` → `medium`
   - else → `low`
5. If `applicationData` was provided, run 5 validation rules (see below). Any `FAIL` bumps priority to `high`.
6. Standardize address (uppercase, abbreviate `STREET→ST` etc., flag valid/partial/invalid).
7. Update the row with everything, `processing_status='completed'`.

### Validation rules

Implemented as TypeScript helpers in the same file:

| Rule | Applies to | Logic |
|---|---|---|
| `name_match` | any doc with `applicationData` | `fuzzyNameMatch(extracted.person_name, application.parent_name)` — normalize lowercase + alphabetic + sorted tokens, then either exact match or ≥2 shared tokens. |
| `address_match` | any doc with `applicationData` | `fuzzyAddressMatch(extracted.address_raw, application.address)` — normalize street-type abbreviations + alphanumeric, then substring or ≥3 shared tokens >2 chars. |
| `date_freshness` | `utility_bill`, `lease_mortgage` | `(today - statement_date)` ≤ 60 days. |
| `expiration_check` | `drivers_license`, `state_id`, `us_passport`, `permanent_resident_card` | `expiration_date > today`. |
| `notary_required` | `affidavit` | `extracted.notary_present === true`. |

Severity is `INFO` on pass, `WARN` or `FAIL` on miss — see the conditional in [process-document/index.ts:225-302](../../supabase/functions/process-document/index.ts#L225-L302).

### Error handling

- Gateway `429` → `"Rate limit exceeded. Please try again later."` (500 response)
- Gateway `402` → `"API credits exhausted. Please add credits to continue."`
- Any other gateway failure → `"AI analysis failed: <body>"`
- JSON parse error → `"Failed to parse document analysis results"`

No retries inside the function. The browser surfaces the error via `toast.error()` and lets the reviewer hit "Re-process".

## `ai-reviewer-assist`

[supabase/functions/ai-reviewer-assist/index.ts](../../supabase/functions/ai-reviewer-assist/index.ts) · 191 lines.

Takes the *already-extracted* document data plus application data and produces a narrative recommendation for the reviewer. **Does not** call the DB.

**Inputs:**

```ts
{ documentData: { doc_type, doc_type_confidence, classification_rationale,
                   extracted_fields, validation_results, quality_flags,
                   overall_confidence, ocr_text },
  applicationData: { parent_name, child_name, address, application_number } }
```

**Output** (see [components/document-review.md](document-review.md#ai-assist-contract)):

```ts
{ success, summary, document_type_rationale, key_extracted_info[],
  potential_issues[], recommendation: 'LIKELY_ACCEPTABLE' | 'LIKELY_REJECT' | 'NEEDS_REVIEW',
  recommendation_confidence, recommendation_rationale, draft_audit_note }
```

The system prompt explicitly forbids auto-approval (see ADR-0003). If the gateway fails or JSON parsing fails, the function still returns 500 but with a `NEEDS_REVIEW` payload the UI can display.

## Seeders

Three demo-only functions, all idempotent-ish (they insert; they don't truncate).

| Function | What it inserts |
|---|---|
| `seed-providers` | 4 test providers (Heritage Academy of Texas, Texas Educational Supply Co, etc.) — see [seed-providers/index.ts:9](../../supabase/functions/seed-providers/index.ts#L9) |
| `seed-transactions` | A set of synthetic reimbursement transactions tied to applications + providers |
| `seed-test-documents` | A set of synthetic document rows pointing at the fixture images under `src/assets/test-docs/` |

These are intentionally callable without auth (`verify_jwt = false`). They should be deleted entirely before the project goes anywhere near real data.

## Adding a new edge function

1. Create `supabase/functions/<name>/index.ts` with a `serve()` handler. Always include the CORS preflight:

   ```ts
   if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
   ```
2. If the browser needs to call it anonymously (demo only), add a `[functions.<name>]` block with `verify_jwt = false` to [supabase/config.toml](../../supabase/config.toml).
3. `supabase functions deploy <name>` (or rely on `supabase start` picking it up locally).
4. Document the contract here.
