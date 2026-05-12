# Transactions

> Reimbursement requests. A transaction is one charge from a provider to be paid out of an ESA account. Each carries a receipt that goes through the same OCR/validation pipeline as application documents.

Last reviewed: 2026-05

## Where

- List page: [src/pages/Transactions.tsx](../../src/pages/Transactions.tsx)
- Review panel: [src/components/transactions/TransactionReviewPanel.tsx](../../src/components/transactions/TransactionReviewPanel.tsx)
- Seeder: [supabase/functions/seed-transactions/index.ts](../../supabase/functions/seed-transactions/index.ts)
- Table: `transactions` (see [database.md](database.md#transactions))

## Shape

A transaction row carries:

```ts
{
  id, application_id, amount, category, provider_name, provider_id,
  description, request_date, status,

  // receipt processing (mirrors documents.* fields)
  receipt_file_path, receipt_file_name, receipt_mime_type,
  receipt_confidence, receipt_extracted_fields,
  receipt_validation_results, receipt_quality_flags,

  // reviewer decision
  reviewed_by, reviewed_at, review_notes, reason_code,

  // audit-batch fields (only used when sampled into a batch)
  audit_status, audit_batch_id, audit_findings, audited_by, audited_at,
}
```

`status` is one of `pending | approved | denied | under_review`.

## Expense categories

Defined in code, not in the DB. Eight values today ([Transactions.tsx:71](../../src/pages/Transactions.tsx#L71)):

`tuition_fees`, `textbooks`, `tutoring`, `educational_therapy`, `curriculum`, `technology`, `special_needs`, `transportation`.

If you add a category, update both the page constants and the seeder (and ideally promote to an enum in a new migration).

## List page

Filterable list with the same controls as the documents page (status, category, search). Clicking a row opens `TransactionReviewPanel` in a dialog.

## Review panel

The reimbursement equivalent of `DocumentReview`:

- Shows the receipt image (loaded from `src/assets/test-docs/` for the demo — real receipts would be served from Storage).
- Displays extracted fields (`amount`, `merchant_name`, `transaction_date`, `category`).
- Runs receipt-specific validation results that were attached at ingestion.
- Reviewer picks **approve** / **deny** / **needs more info** and writes notes.

Decision writes the same shape as document decisions (status update + audit_log entry) and triggers `updateApplicationStatus()`. There's no `transaction_decisions` table — the decision is stored inline on the transaction row.

## Audit interplay

When a transaction is selected into an audit batch (see [audit-sampling.md](audit-sampling.md)), its `audit_status` flips from `not_audited` → `selected_for_audit`. A subsequent audit review writes `audit_findings` and sets `audit_status='audited'`. The reviewer-decision flow (`status`) and the audit flow (`audit_status`) are independent: a transaction can be `approved` and also `selected_for_audit`.

## Receipt images in the demo

[Transactions.tsx:38](../../src/pages/Transactions.tsx#L38) imports a small set of fixture receipts from `src/assets/test-docs/`:

```ts
const receiptImages = {
  tuition_fees: receiptTuition,
  textbooks: receiptTextbooks,
  tutoring: receiptTutoring,
  educational_therapy: receiptTherapy,
  curriculum: receiptTextbooks,  // fallback
};
```

These are only used when a transaction was seeded by `seed-transactions` and doesn't have a real `receipt_file_path`. Real uploaded receipts come from Storage.
