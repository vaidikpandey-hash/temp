# Services layer

> Thin wrappers over the Supabase client. The pages call these instead of building queries inline when the operation is non-trivial or shared.

Last reviewed: 2026-05

There are two service modules. Keep them small — anything that grows beyond a few hundred lines should probably move to an Edge Function or be split.

## `documentService.ts`

[src/services/documentService.ts](../../src/services/documentService.ts) · 326 lines.

| Function | Purpose |
|---|---|
| `uploadDocument(file, applicationId?, intakeChannel, sourceNotes?)` | Uploads to Storage at `uploads/{ts}_{safeName}` and inserts a `documents` row with `processing_status='pending'`. Returns `{ documentId }`. |
| `processDocument(documentId, applicationData?)` | Downloads the file from Storage, base64-encodes it, invokes the `process-document` edge function, returns the AI summary. The edge function does the DB update itself, so this returns just for UI feedback. |
| `getAIReviewerAssist(documentData, applicationData)` | Invokes the `ai-reviewer-assist` edge function. Returns summary + recommendation + draft audit note. Provides a `NEEDS_REVIEW` fallback on error. |
| `recordDocumentDecision(documentId, decision, reasonCodes, reviewerNotes, aiAssistSnapshot?, validationResultsSnapshot?, extractedFieldsSnapshot?)` | The big one. Five sequential writes: insert `document_decisions`, update `documents.status`, insert `audit_log`, then call `updateApplicationStatus()`. See [DocumentReview](document-review.md). |
| `fetchDocuments(options)` | Filtered, paginated, priority-ordered fetch. Used by the Documents list page. |

### Why base64 instead of a signed URL?

`processDocument` reads the file from Storage and base64-encodes it client-side before sending it to the edge function. The alternative — passing a signed URL and letting the edge function download — would be cleaner. It's not done today because:

- The browser already has bandwidth to and from Supabase.
- It keeps the edge function pure (no Storage credentials needed beyond what comes in the call).
- Base64 inflation (~33%) isn't material at the file sizes we're seeing.

If you ever raise the 50 MB upload limit, revisit this — passing a URL becomes the right move past ~10 MB.

## `applicationWorkflowService.ts`

[src/services/applicationWorkflowService.ts](../../src/services/applicationWorkflowService.ts) · 209 lines.

| Function | Purpose |
|---|---|
| `updateApplicationStatus(applicationId)` | Reads all docs + transactions for an application, runs the rollup rules, writes the new status, appends to `audit_log`. |
| `getDashboardMetrics()` | Bulk-fetches four tables, returns the aggregate counts the dashboard renders. |

### Rollup rules (from `updateApplicationStatus`)

```
1.  any document.status == rejected               → denied
2.  any transaction.status == denied              → denied
3.  any document.status == needs_more_info        → needs_more_info
4.  any transaction.status == under_review        → needs_more_info
5.  all docs accepted AND all txns approved
       AND no pending docs AND no pending txns    → approved
6.  any pending doc or txn                        → under_review
7.  else                                          → under_review   (safety default)
```

The order matters: a single rejected document makes the whole application denied even if everything else is approved. Mirror this exactly if you ever need to re-implement the rollup elsewhere (e.g. as a DB trigger).

```ts
// excerpt — applicationWorkflowService.ts:64
if (hasRejectedDoc || hasDeniedTx) {
  newStatus = 'denied';
} else if (hasNeedsInfoDoc || hasNeedsReviewTx) {
  newStatus = 'needs_more_info';
} else if (allDocsAccepted && allTxApproved && !hasPendingDoc && !hasPendingTx) {
  newStatus = 'approved';
} else if (hasPendingDoc || hasPendingTx) {
  newStatus = 'under_review';
} else {
  newStatus = 'under_review';
}
```

Every status change writes a row to `audit_log` with the full set of doc/txn statuses observed, so the reasoning is reconstructable forever after.
