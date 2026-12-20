# Outcome: ChatGPT primary web search via Pi openai-codex

Work item: `261220-1909-chatgpt-primary-web-search-via-pi-openai-codex`
Disposition: completed
Date: 2026-12-20

## Delivered scope

Implemented local `openai-codex` search from any chat model via Pi's built-in stored subscription OAuth. Only completed hosted searches with structured final HTTP(S) citations produce results. Added keyless picker and schema support, shared login-aware visibility, safe errors and cancellation handling. Preserved configured once-only fallback, independent Firecrawl fetch, interceptors and the Brave default. Added tests, package documentation and architecture guidance.

## Deviations from plan

None from the amended contract. User-approved D7 moved rollout after the checkpoint; local completion does not mean activation.

## Verification summary

The first probe was inconclusive. The separately approved corrected Pi 1.10.0 probe verified a completed search and a valid official `nodejs.org` citation on the same response. All 461 package tests, TypeScript, Biome, host dependency and import-specifier checks and Git checks passed. Independent Focused, Standards and Spec reviews passed without findings or retries. Operational validation and archive preflight passed.

## Retained, reverted, or transferred work

Both attempts and the installation finding are preserved in [verification.md](verification.md). The installed Git package and settings remain unchanged. No backlog edits or handoffs.

## Residual risks

The consuming Git installation lacks the provider. Fresh installed-tool routing is not yet verified. Pi changes to registry identity or stream shapes may require revalidation; absent evidence fails closed.

## Follow-up work items

- Post-checkpoint rollout pending separate approvals: push, update the existing Git installation, confirm provider loading, preview the effective three routing fields and check environment precedence before a local edit, then verify cited Codex search without fallback and ordinary Firecrawl fetch in fresh Pi.
- Backlog candidates (not added): none.

## Source references

[Plan and D7](plan.md), [verification](verification.md), [provider](../../../packages/rpiv-web-tools/providers/openai-codex.ts), [tests](../../../packages/rpiv-web-tools/web-tools.openai-codex.test.ts), [local setup](../../../packages/rpiv-web-tools/docs/configuration.md#chatgpt-search-with-firecrawl).

## Wiki updates

- [Upstream sync](../../../wiki/workflows/upstream-sync.md): preserve subscription-only Codex, shared visibility, evidence checks and cancellation handling.
- [Research](../../../wiki/research/pi-chatgpt-search.md) and [index](../../../wiki/index.md): planning comparison of Pi routes and hosted search evidence.
- [Wiki log](../../../wiki/log.md): recorded research and keep-list updates. Stale-status scan: zero hits.
