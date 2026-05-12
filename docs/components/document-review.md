# Document Review

> The big reviewer screen. Document viewer in the middle, extracted info + AI assist on the right, application docs + validation rules on the left. This is the most complex page in the app.

Last reviewed: 2026-05

## Where

- Page: [src/pages/DocumentReview.tsx](../../src/pages/DocumentReview.tsx)
- Panels: [src/components/document-review/](../../src/components/document-review/)
  - `EnhancedDocumentViewer.tsx` — center: image / PDF preview with page navigation
  - `EnhancedExtractedInfoPanel.tsx` — right: structured extracted fields w/ confidence pills
  - `EnhancedRulesSidebar.tsx` — left: validation rules pass/warn/fail
  - `EnhancedAIAssistPanel.tsx` — right: AI recommendation + draft audit note
  - `ApplicationDocumentsSidebar.tsx` — left: other docs for the same application
  - `DocumentUpload.tsx` — modal/drawer for adding documents

The non-`Enhanced` versions (`DocumentViewer.tsx`, `ExtractedInfoPanel.tsx`, …) are earlier variants kept around but not wired up. Don't edit them; remove them when you're ready to commit to the enhanced layout.

## URL params

- `?id=<documentId>` — focus a specific document.
- `?app=<applicationId>` — show all documents for an application (including already-decided ones).

If neither is given, the page shows all `status='pending_review'` documents across applications.

## What the user does

1. Lands on the page; the first document loads into the viewer.
2. AI assist runs automatically on load (or after a manual "Get AI Help" press, depending on panel state). Calls `getAIReviewerAssist()` → `ai-reviewer-assist` edge function.
3. Reviewer reads the extracted fields, hovers a field → corresponding region highlights in the viewer (via `highlightedField` state, [DocumentReview.tsx:75](../../src/pages/DocumentReview.tsx#L75)).
4. Reviewer reads validation results in the left sidebar (`name_match`, `address_match`, `date_freshness`, `expiration_check`, `notary_required`).
5. Reviewer writes notes, picks reason codes, clicks **Accept** / **Reject** / **Needs Info**.
6. `recordDocumentDecision()` writes `document_decisions` + updates the document + appends to `audit_log` + recomputes the application status.

## Data path

```mermaid
flowchart LR
    URL["URL ?id=&app="] --> Page[DocumentReview.tsx]
    Page -->|select| documents
    Page -->|select| applications
    Page -->|invoke ai-reviewer-assist| EF[(edge fn)]
    Page -->|recordDocumentDecision| Svc[documentService]
    Svc -->|insert| document_decisions
    Svc -->|update| documents
    Svc -->|insert| audit_log
    Svc -->|updateApplicationStatus| applications
```

All five DB writes happen on a single "Accept/Reject" click. They are sequential awaits, not a real transaction — if the page crashes between writes, you can end up with a decision row but no application rollup. The rollup will be re-derived correctly the next time *anything* changes on the application, so this is recoverable.

## Highlighted-field interaction

Hovering or clicking a field on the right panel sets `highlightedField` in page state. The viewer reads this and (where the extracted field has a `source_snippet` and bounding box) draws an overlay. Today only a subset of fields carry bbox data — the rest just blink in the panel.

## AI assist contract

```ts
// what the page sends:
{ documentData: { doc_type, doc_type_confidence, classification_rationale,
                  extracted_fields, validation_results, quality_flags,
                  overall_confidence, ocr_text },
  applicationData: { parent_name, child_name, address, application_number } }

// what comes back:
{ success: true,
  summary: string,              // 2-3 sentences
  document_type_rationale: string,
  key_extracted_info: string[],
  potential_issues: string[],
  recommendation: 'LIKELY_ACCEPTABLE' | 'LIKELY_REJECT' | 'NEEDS_REVIEW',
  recommendation_confidence: number,   // 0-100
  recommendation_rationale: string,
  draft_audit_note: string }    // reviewer can copy verbatim into their notes
```

If the edge function returns an error, the page shows a fallback `NEEDS_REVIEW` recommendation with "AI assistance unavailable. Please review manually." See [documentService.ts:189](../../src/services/documentService.ts#L189) and [ai-reviewer-assist/index.ts:161](../../supabase/functions/ai-reviewer-assist/index.ts#L161).

## Snapshots on decision

When the reviewer decides, `recordDocumentDecision()` snapshots three things into `document_decisions`:

- `ai_assist_snapshot` — exactly what the AI said at decision time.
- `validation_results_snapshot` — the rule outcomes the reviewer saw.
- `extracted_fields_snapshot` — fields as extracted (before any later re-processing).

This is the audit trail. If the AI changes, the snapshot doesn't — an auditor a year later can see what the reviewer was looking at.
