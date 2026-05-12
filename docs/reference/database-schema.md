# Database schema reference

> Every table, every column. Use as a lookup. Source of truth is [supabase/migrations/](../../supabase/migrations/).

Last reviewed: 2026-05

For an *overview* and the philosophy (rollup rules, RLS posture, etc.) read [components/database.md](../components/database.md) first.

## Enums

| Enum | Values |
|---|---|
| `doc_classification_type` | `utility_bill`, `lease_mortgage`, `drivers_license`, `state_id`, `voter_registration`, `government_letter`, `affidavit`, `irs_transcript`, `w2`, `pay_stub`, `iep_504`, `birth_certificate`, `naturalization_cert`, `consular_report`, `us_passport`, `permanent_resident_card`, `immigration_order`, `dhs_documentation`, `other` |
| `validation_status` | `valid`, `invalid`, `partial`, `not_found`, `pending` |
| `review_priority` | `high`, `medium`, `low` |
| `decision_type` | `accept`, `reject`, `needs_info` |

## `applications`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` | PK |
| `application_number` | text |  | UNIQUE |
| `child_name` | text |  | required |
| `child_dob` | date |  |  |
| `parent_name` | text |  | required |
| `parent_email` | text |  |  |
| `address_street1` | text |  |  |
| `address_street2` | text |  |  |
| `address_city` | text |  |  |
| `address_state` | text |  |  |
| `address_zip` | text |  |  |
| `address_standardized` | text |  |  |
| `status` | text | `'pending_review'` | See [Applications](../components/applications.md#status-values) |
| `priority` | text | `'medium'` | `low|medium|high|urgent` |
| `region` | text |  |  |
| `assigned_to` | uuid |  | FK to a future `users` table (not modeled yet) |
| `submitted_at` | timestamptz | `now()` |  |
| `created_at` | timestamptz | `now()` |  |
| `updated_at` | timestamptz | `now()` | Touched by trigger on UPDATE |

## `documents`

Big table — grouped by section.

### File / intake

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` |  |
| `application_id` | uuid |  | FK → `applications.id ON DELETE SET NULL` |
| `file_name` | text |  | required |
| `file_path` | text |  | required, `uploads/{ts}_{safeName}` |
| `file_hash` | text |  | Not currently set by the upload path; reserved for dedup |
| `file_size` | int |  | bytes |
| `mime_type` | text |  | required |
| `page_count` | int | `1` |  |
| `intake_channel` | text | `'portal_upload'` | `portal_upload | email | manual_scan | bulk_upload` |
| `intake_user_id` | uuid |  |  |
| `intake_timestamp` | timestamptz | `now()` |  |
| `source_notes` | text |  |  |

### OCR / classification / extraction

| Column | Type | Default | Notes |
|---|---|---|---|
| `ocr_text` | text |  | Full OCR result |
| `ocr_blocks` | jsonb |  | Per-block bounding boxes (not currently populated) |
| `ocr_processed_at` | timestamptz |  |  |
| `doc_type` | `doc_classification_type` |  | Predicted by AI |
| `doc_type_confidence` | int |  | 0–100 |
| `classification_rationale` | text |  | One-line AI explanation |
| `classification_processed_at` | timestamptz |  |  |
| `extracted_fields` | jsonb | `'{}'` | `{ field_name: { value, confidence, source_snippet } }` |
| `extraction_processed_at` | timestamptz |  |  |

### Address validation

| Column | Type | Default | Notes |
|---|---|---|---|
| `address_raw` | text |  | As extracted |
| `address_standardized` | text |  | Normalized by `standardizeAddress()` in `process-document` |
| `address_validation_status` | `validation_status` | `'pending'` | `valid|invalid|partial` |
| `address_validation_notes` | text |  |  |

### Quality / validation

| Column | Type | Default | Notes |
|---|---|---|---|
| `overall_confidence` | int |  | 0–100 |
| `quality_flags` | text[] | `'{}'` | `LOW_IMAGE_QUALITY`, `BLURRY_TEXT`, `MISSING_PAGES_SUSPECTED`, `CROPPED_TEXT`, `HANDWRITING_DETECTED` |
| `review_priority` | `review_priority` | `'medium'` | Set by `process-document` based on confidence + flags |
| `validation_results` | jsonb | `'[]'` | Array of `{ rule_id, rule_name, pass_fail, severity, explanation, evidence }` |

### Processing & review

| Column | Type | Default | Notes |
|---|---|---|---|
| `processing_status` | text | `'pending'` | `pending|processing|completed|failed` |
| `processing_error` | text |  |  |
| `processing_started_at` | timestamptz |  |  |
| `processing_completed_at` | timestamptz |  |  |
| `status` | text | `'pending_review'` | `pending_classification|pending_review|accepted|rejected|needs_more_info` |
| `reviewed_by` | uuid |  |  |
| `reviewed_at` | timestamptz |  |  |
| `review_notes` | text |  |  |
| `reason_code` | text |  | First code from `document_decisions.reason_codes` |
| `page_images` | jsonb | `'[]'` | Reserved for per-page thumbnails |
| `version_history` | jsonb | `'[]'` | Reserved |
| `created_at` / `updated_at` | timestamptz | `now()` | Trigger maintains `updated_at` |

## `document_decisions`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` |  |
| `document_id` | uuid |  | FK → `documents.id ON DELETE CASCADE` |
| `decision` | `decision_type` |  | `accept|reject|needs_info` |
| `reason_codes` | text[] | `'{}'` |  |
| `reviewer_notes` | text |  |  |
| `validation_results_snapshot` | jsonb |  | What the reviewer saw |
| `ai_assist_snapshot` | jsonb |  | What the AI said |
| `extracted_fields_snapshot` | jsonb |  | Extracted fields at decision time |
| `reviewer_id` | uuid |  |  |
| `created_at` | timestamptz | `now()` |  |

Append-only (no UPDATE policy).

## `transactions`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` |  |
| `application_id` | uuid |  | FK → `applications.id` |
| `amount` | decimal(10,2) |  | required |
| `category` | text |  | required; see [Transactions](../components/transactions.md#expense-categories) |
| `provider_name` | text |  | required |
| `provider_id` | text |  | Loosely connected to `providers.id` (string, not FK) |
| `description` | text |  |  |
| `request_date` | date | `CURRENT_DATE` |  |
| `status` | text | `'pending'` | `pending|approved|denied|under_review` |
| `receipt_file_path` | text |  |  |
| `receipt_file_name` | text |  |  |
| `receipt_mime_type` | text |  |  |
| `receipt_confidence` | int |  | 0–100 |
| `receipt_extracted_fields` | jsonb | `'{}'` |  |
| `receipt_validation_results` | jsonb | `'[]'` |  |
| `receipt_quality_flags` | text[] | `'{}'` |  |
| `reviewed_by` | uuid |  |  |
| `reviewed_at` | timestamptz |  |  |
| `review_notes` | text |  |  |
| `reason_code` | text |  |  |
| `audit_status` | text | `'not_audited'` | `not_audited|selected_for_audit|audited` |
| `audit_batch_id` | uuid |  | Soft FK to `audit_batches.id` |
| `audit_findings` | jsonb | `'[]'` |  |
| `audited_by` | uuid |  |  |
| `audited_at` | timestamptz |  |  |
| `created_at` / `updated_at` | timestamptz | `now()` |  |

## `audit_batches`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` |  |
| `batch_number` | text |  | UNIQUE, e.g. `AUDIT-2026-Q2-001` |
| `created_by` | uuid |  |  |
| `population_start_date` | date |  | required |
| `population_end_date` | date |  | required |
| `region` | text | `'All Regions'` |  |
| `total_population` | int |  | required |
| `sample_size` | int |  | required |
| `sample_percentage` | decimal(5,2) | `10.00` |  |
| `random_seed` | text |  | Currently `seed-{timestamp}` |
| `status` | text | `'pending'` | `pending|in_progress|completed` |
| `completed_at` | timestamptz |  |  |
| `created_at` / `updated_at` | timestamptz | `now()` |  |

## `providers`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` |  |
| `name` | text |  | required |
| `type` | text |  | required, e.g. "Private School", "Curriculum Provider" |
| `status` | text | `'pending_review'` | `active|suspended|pending_review|inactive` |
| `address_*` | text |  |  |
| `contact_email` | text |  |  |
| `contact_phone` | text |  |  |
| `website` | text |  |  |
| `accreditation_status` | text |  |  |
| `accreditation_expiry` | date |  |  |
| `last_audit_date` | date |  |  |
| `compliance_checklist` | jsonb | `'[]'` | Array of `{ id, requirement, status, verified_at }` |
| `total_transactions` | int | `0` | Snapshot — not auto-updated |
| `total_amount` | numeric | `0` | Snapshot — not auto-updated |
| `created_at` / `updated_at` | timestamptz | `now()` |  |

## `eligibility_checklists`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` |  |
| `application_id` | uuid |  | FK → `applications.id ON DELETE CASCADE` |
| `items` | jsonb | `'[]'` | Checklist items |
| `completed_at` | timestamptz |  |  |
| `completed_by` | uuid |  |  |
| `created_at` / `updated_at` | timestamptz | `now()` |  |

## `audit_log`

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid | `gen_random_uuid()` |  |
| `timestamp` | timestamptz | `now()` |  |
| `user_id` | uuid |  |  |
| `user_name` | text |  |  |
| `action` | text |  | required, free-text verb |
| `entity_type` | text |  | required, e.g. `document`, `application` |
| `entity_id` | uuid |  | The affected row |
| `details` | jsonb | `'{}'` | Whatever context the caller wants |
| `ip_address` | text |  | Not currently populated |

Append-only — no UPDATE policy. Treat as a permanent ledger.
