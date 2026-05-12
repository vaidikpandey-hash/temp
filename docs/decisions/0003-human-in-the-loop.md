# ADR-0003 — Human-in-the-loop; AI is advisory only

**Status:** Accepted · **Date:** 2026-01

## Context

ESA compliance decisions affect families and providers and are audited. A false approve or false deny has legal and political consequences. We will not auto-decide.

## Decision

The AI produces a *recommendation* (`LIKELY_ACCEPTABLE` / `LIKELY_REJECT` / `NEEDS_REVIEW`) and a draft audit note. A reviewer must click accept / reject / needs_info; only then does `document_decisions` get a row and the application status change.

This is enforced at three layers:

1. **Prompt.** The reviewer-assist system prompt ([ai-reviewer-assist/index.ts:53](../../supabase/functions/ai-reviewer-assist/index.ts#L53)) says explicitly *"recommendations are advisory only. Human reviewers make all final decisions. Never auto-approve documents"*.
2. **Code.** No code path writes to `document_decisions` without a reviewer action.
3. **Schema.** `document_decisions.decision` is an enum of `accept | reject | needs_info` recorded with the reviewer's notes, snapshotted AI output, and validation results — so an auditor can reconstruct *what the reviewer saw* at decision time.

## Consequences

- ✅ Defensible audit trail. Each decision row carries `ai_assist_snapshot` and `validation_results_snapshot`.
- ✅ Bugs in the AI pipeline downgrade to quality issues, not compliance incidents.
- ⚠️ Reviewer throughput is the bottleneck — measure it.
- ⚠️ Two reviewers acting on the same document simultaneously can race the rollup (`updateApplicationStatus`). Acceptable today because each reviewer sees the row's current status before clicking, and the rollup is deterministic from final state. Re-evaluate if the team grows past ~4 concurrent reviewers.
