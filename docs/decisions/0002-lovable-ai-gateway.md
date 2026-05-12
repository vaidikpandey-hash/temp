# ADR-0002 — Lovable AI Gateway for vision + extraction

**Status:** Accepted · **Date:** 2026-01

## Context

The product needs vision OCR + classification + structured field extraction on every uploaded document. We didn't want to manage credentials for multiple model providers, and we wanted an OpenAI-compatible chat API so we can swap models with a string change.

## Decision

Call the Lovable AI Gateway at `https://ai.gateway.lovable.dev/v1/chat/completions` from the `process-document` and `ai-reviewer-assist` edge functions. Default model: `google/gemini-2.5-flash` (fast + cheap + multimodal).

The single secret `LOVABLE_API_KEY` is read from edge-function env (`Deno.env.get`). The browser never sees it.

## Consequences

- ✅ Provider-agnostic call site. Changing `model` flips between Gemini / Claude / OpenAI without code changes elsewhere.
- ✅ One vendor relationship and one bill.
- ⚠️ Gateway availability is on the critical path. Both edge functions return useful fallbacks (`NEEDS_REVIEW` recommendation, manual-review prompt) on 4xx/5xx — see `ai-reviewer-assist/index.ts:160`.
- ⚠️ Rate-limit (`429`) and credit-exhausted (`402`) responses surface as user-visible errors. Pre-production: needs a small retry/back-off and a banner.
- ⚠️ Choosing `gemini-2.5-flash` is a quality/cost trade. Bumping to `gemini-2.5-pro` is one string change but will roughly double the per-doc cost and latency. Re-evaluate when confidence scores drop or false-classification rates rise.
