# Documents list

> Cross-application list of every document. Filter by status, doc type, review priority. Click "View" to jump into the review screen.

Last reviewed: 2026-05

## Where

- Page: [src/pages/Documents.tsx](../../src/pages/Documents.tsx)
- Upload modal: [components/document-review/DocumentUpload.tsx](../../src/components/document-review/DocumentUpload.tsx)
- Fetch helper: `fetchDocuments()` in [src/services/documentService.ts:283](../../src/services/documentService.ts#L283)

## What it does

Lists every row in `documents`. Each row shows:

- Filename + intake channel + timestamp
- Doc type (Driver's License, Utility Bill, …) + classification confidence
- Status (Pending Classification → Pending Review → Accepted / Rejected / Needs More Info)
- Overall confidence + review priority (high / medium / low) + quality flag count

## Sort order

Reviewer-targeted: the highest-priority + lowest-confidence rows come first.

```ts
.order('review_priority',     { ascending: true })           // high → medium → low
.order('overall_confidence',  { ascending: true, nullsFirst: false })
.order('created_at',          { ascending: false })
```

(see [documentService.ts:293](../../src/services/documentService.ts#L293))

This is also what `DocumentReview` uses when iterating through documents. The two pages share the ordering on purpose: clicking "View" on the top row of `/documents` lands you on the same first document the review queue would have shown.

## Upload

The "Upload" button opens `DocumentUpload`. The flow:

1. User picks a file (mime allowlist: `pdf`, `jpeg`, `png`, `webp`, `tiff`; 50 MB max).
2. `uploadDocument()` puts it at `uploads/{timestamp}_{safeFilename}` in the `documents` bucket and inserts a row with `processing_status='pending'`.
3. Caller (the page) then calls `processDocument(docId, applicationData?)` which invokes the `process-document` edge function.
4. On completion, the row's `processing_status` flips to `completed` and the table re-renders showing extracted fields, doc_type, confidence, etc.

If you upload **without** picking an application, validation rules that need application context (name match, address match) are skipped — only the OCR + classification + quality flags run.

## Filters

- **Status** — pending_classification / pending_review / accepted / rejected / needs_more_info
- **Doc type** — any of the 19 enum values ([types/index.ts:43](../../src/types/index.ts#L43))
- **Priority** — high / medium / low
- **Has quality flags** — boolean

All filters are sent to Supabase (server-side) so this page handles a large table fine.

## Re-process

There's a "re-run AI" affordance on rows where processing failed. It just calls `processDocument(id)` again. There's currently no idempotency guard — re-running on a completed document will overwrite its fields.
