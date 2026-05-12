# Database

> Postgres schema, RLS, and the `documents` Storage bucket. The source of truth is [supabase/migrations/](../../supabase/migrations/) — this doc is a guided tour.

Last reviewed: 2026-05

## Tables

### `applications`

Central object. One row per ESA application from a parent.

Key columns: `id`, `application_number` (unique), `child_name`, `child_dob`, `parent_name`, `parent_email`, `address_*`, `address_standardized`, `status`, `priority`, `region`, `assigned_to`, `submitted_at`.

Status: `submitted | pending_review | under_review | approved | denied | needs_more_info`. Set entirely by `applicationWorkflowService.updateApplicationStatus()` — see [components/services.md](services.md).

### `documents`

Every uploaded document. Application docs and reimbursement-receipt docs share this table.

Sections of the row:

- **File:** `file_path`, `file_name`, `file_hash`, `file_size`, `mime_type`, `page_count`.
- **Intake:** `intake_channel`, `intake_user_id`, `intake_timestamp`, `source_notes`.
- **OCR:** `ocr_text`, `ocr_blocks` (jsonb), `ocr_processed_at`.
- **Classification:** `doc_type` (enum), `doc_type_confidence`, `classification_rationale`.
- **Extraction:** `extracted_fields` (jsonb), `extraction_processed_at`.
- **Address validation:** `address_raw`, `address_standardized`, `address_validation_status` (enum), `address_validation_notes`.
- **Quality:** `overall_confidence`, `quality_flags` (text[]), `review_priority` (enum).
- **Validation:** `validation_results` (jsonb array).
- **Processing status:** `processing_status` (`pending|processing|completed`), `processing_error`, started/completed timestamps.
- **Review:** `status` (`pending_classification|pending_review|accepted|rejected|needs_more_info`), `reviewed_by`, `reviewed_at`, `review_notes`, `reason_code`.

FK: `application_id → applications.id ON DELETE SET NULL`. (A document can exist before being attached to an application — orphans are intentional.)

### `document_decisions`

Append-only history. Every accept/reject/needs_info action writes a row.

Columns: `document_id` (FK), `decision` (enum `accept|reject|needs_info`), `reason_codes` (text[]), `reviewer_notes`, plus three snapshot jsonbs (`validation_results_snapshot`, `ai_assist_snapshot`, `extracted_fields_snapshot`), `reviewer_id`, `created_at`.

Why the snapshots: see ADR-0003. If the AI changes later, an auditor reconstructs *what the reviewer saw* from the snapshot.

### `eligibility_checklists`

One row per application. The `items` jsonb is an array of `{ id, requirement, status, document_id, verified_at }`. Not heavily used in the UI yet.

### `transactions`

Reimbursement requests. Mirrors documents but for receipts.

Status: `pending | approved | denied | under_review`. Audit fields: `audit_status`, `audit_batch_id`, `audit_findings`, `audited_by`, `audited_at`.

The audit columns are independent of the regular review columns — a transaction can be `status='approved'` and `audit_status='selected_for_audit'` simultaneously.

### `audit_batches`

A sampled population for compliance audit. `random_seed`, `sample_size`, `sample_percentage` (default 10.00), date window, region. See [components/audit-sampling.md](audit-sampling.md).

### `providers`

Schools, vendors, tutors. `compliance_checklist` is a jsonb array (not normalized).

### `audit_log`

Append-only event stream. `action` is a free-text verb (`document_accept`, `application_status_updated`, …); `entity_type` + `entity_id` link to the affected row; `details` is jsonb. Every status-changing operation writes here. Treat as immutable — there are no `UPDATE` policies.

## Enums

Defined in the first migration ([supabase/migrations/20260106044913…](../../supabase/migrations/20260106044913_6a149fd1-3b82-4bb4-9328-0c7b11d11ce9.sql#L1)):

- `doc_classification_type` — 19 values, matches `DocumentType` in [src/types/index.ts:43](../../src/types/index.ts#L43).
- `validation_status` — `valid | invalid | partial | not_found | pending`.
- `review_priority` — `high | medium | low`.
- `decision_type` — `accept | reject | needs_info`.

When you add a doc type, you must add it in *three* places: the migration's enum, the TS type, and the `documentTypeLabels` map in [Documents.tsx:57](../../src/pages/Documents.tsx#L57).

## RLS

Every table has RLS enabled. **All policies are currently `USING (true)`** for both `authenticated` and `anon` roles. See [ADR-0004](../decisions/0004-permissive-rls-demo.md). The full policy list is in:

- [20260106044913…](../../supabase/migrations/20260106044913_6a149fd1-3b82-4bb4-9328-0c7b11d11ce9.sql#L196) — authenticated policies
- [20260106050039…](../../supabase/migrations/20260106050039_bdf29a49-9cd8-44d4-8b4c-b1769f69ab6a.sql) — anon policies

## Storage

One bucket: `documents`.

- Private (not public).
- 50 MB file size limit.
- Mime allowlist: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`, `image/tiff`.
- Anon + authenticated SELECT/INSERT/UPDATE policies (same demo caveat as the tables).
- Files at `uploads/{timestamp}_{safeName}`.

## Triggers

A single utility function `update_updated_at_column()` sets `NEW.updated_at = now()` on UPDATE. Wired up for `documents`, `applications`, `eligibility_checklists`, `transactions`, `audit_batches`, `providers`.

## Migrations

| File | Adds |
|---|---|
| `20260106044913_…sql` | Enums, `documents`, `document_decisions`, `applications`, `eligibility_checklists`, `audit_log`, RLS, storage bucket, triggers. |
| `20260106050039_…sql` | Anon policies for the demo. |
| `20260108201909_…sql` | `transactions`, `audit_batches`. |
| `20260108215655_…sql` | `providers`. |

After editing the schema, regenerate the TS types: `supabase gen types typescript --local > src/integrations/supabase/types.ts`.

For per-column defaults, defaults, and types, see [reference/database-schema.md](../reference/database-schema.md).
