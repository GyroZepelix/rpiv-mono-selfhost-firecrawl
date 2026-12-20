---
schema_version: 1
episode_id: "2026-12-20-1942-gamemaster-checkpoint-261220-1909-chatgpt-primary-web-search-via-pi-openai-codex"
timestamp: "2026-12-20T19:42:56+01:00"
summary: "Completed and archived local subscription-only ChatGPT search support with Firecrawl fallback and fetch; the Git-installed Pi rollout remains pending."
kind: "gamemaster-checkpoint"
status: "shipped"
work_item: "261220-1909-chatgpt-primary-web-search-via-pi-openai-codex"
current: "direct"
---

# Gamemaster checkpoint: 261220-1909-chatgpt-primary-web-search-via-pi-openai-codex/direct

Date: 2026-12-20
Work item: 261220-1909-chatgpt-primary-web-search-via-pi-openai-codex
Status: shipped
In one line: Completed and archived local subscription-only ChatGPT search support with Firecrawl fallback and fetch; the Git-installed Pi rollout remains pending.

## Goal

Use the Pi Codex subscription to search from any chat model, without substituting paid API credentials, treating generated links as citations, or changing the package default.

## How we approached it

We checked the provider and model catalogs before editing source. An isolated approved public Node.js query through Pi produced a hosted search action and a final message. The first run could not establish URL validity from the sanitized evidence. A separately approved corrected probe established a usable official citation on the same completed response. The final message arrived as an output item even though the terminal output array was empty.

After pinning visibility behavior, we replaced the Anthropic fallback exception with provider metadata and added the keyless Codex search provider. Tests exercised the registered tools with temporary config and mocked Firecrawl. An offline package check then exposed a gap between the development checkout and the installation that consumes the user config.

## Key decisions

- The implementation used Pi’s registry and an isolated request, rejecting ambiguous routes and incomplete search evidence. No generated answer was included.
- The user chose a direct amendment to separate local acceptance from deployment. The Git installation was retained rather than switching to the checkout.

## What did not work

- The initial sanitizer recognized only selected release paths. Its missing URL output could not distinguish an unusable citation from an unrecognized path. That run stopped without provider edits.
- The installed Git copy lacked the provider and its registration. Activation stopped before any settings edits.

## Current state and where we left off

- Shipped/verified: the local direct item was completed and archived after approval. No package default changed.
- Pending: the checkpoint commit, push, Pi update, effective routing change and installed-tool smoke checks. This episode records no deployment.

## Source of truth

- [Archived plan](../../spec/archive/261220-1909-chatgpt-primary-web-search-via-pi-openai-codex/plan.md): scope and D7 order.
- [Verification](../../spec/archive/261220-1909-chatgpt-primary-web-search-via-pi-openai-codex/verification.md): both probes, installation finding, tests and reviews.
- [Outcome](../../spec/archive/261220-1909-chatgpt-primary-web-search-via-pi-openai-codex/outcome.md): local disposition and follow-up.
- [Provider](../../packages/rpiv-web-tools/providers/openai-codex.ts) and [tests](../../packages/rpiv-web-tools/web-tools.openai-codex.test.ts): route and response guards.

## Verification

- Done: corrected Pi 1.10.0 probe with gpt-6.1-sol; all 461 web-tools tests, TypeScript, Biome, dependency and specifier checks, Git checks, independent Focused, Standards and Spec reviews, archive and operational validation.
- Not verified yet: effective routing in fresh Pi after updating the Git package. The isolated query was not an end-to-end registered-tool check.
- Remaining gate violations: none.

## Open questions, blockers, next safe action

- Open/blocked: rollout requires separate approvals; the current installed copy cannot activate this provider.
- Next safe action: Gamemaster can prepare the explicit-path checkpoint, excluding the unrelated backlog and handoff.

## Dynamic knowledge trail

- [Web tools verification](../conventions/web-tools-verification.md): topic-specific guidance, including a promotion from [observations](../observations.md).
