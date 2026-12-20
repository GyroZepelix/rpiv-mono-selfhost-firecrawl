# Plan: ChatGPT primary web search via Pi openai-codex

Work item: `261220-1909-chatgpt-primary-web-search-via-pi-openai-codex`
Status: Planned
Created: 2026-12-20
Updated: 2026-12-20
Assurance: high - a wrong auth route can expose subscription credentials or incur API charges. A failed search can also look successful if fallback or generated links mask it.

## Goal

Deliver and verify local support for `openai-codex` as the user's primary `web_search` provider in `rpiv-web-tools`, regardless of the chat model, with Firecrawl as search fallback and `web_fetch` provider. Do not change the package default. Activation on the user's Git-installed Pi is a separate post-checkpoint follow-up.

## Context

At `7237f090`, [Anthropic](../../../packages/rpiv-web-tools/providers/anthropic.ts) already uses the Pi registry, payload and raw event hooks. [web-tools.ts](../../../packages/rpiv-web-tools/web-tools.ts) passes the registry, formats results and handles fallback and fetch separately. Reuse these seams, not Anthropic's credential resolution, API-key transport, wire parser or answer-only success. The [route comparison](../../../wiki/research/pi-chatgpt-search.md) verifies Pi's hooks and login design, not this account's ability to get structured citations. The separate `openai` sign-in has better public search documentation but is not the selected login.

## Requirements and decision log

- **D1. Evidence before code.** Require the approved, successful Codex-only probe below. No provider edits, including refactoring, until it passes.
- **D2. Subscription only.** Use the built-in Pi `openai-codex` provider and `openai-codex-responses` model via `SearchContext.modelRegistry`. Require stored OAuth and subscription metadata, not merely a configured key. Reject absent, ambiguous, overridden or non-Codex routes. Let Pi authenticate and refresh. Never read credentials, copy headers, log raw errors/events, or send tokens directly. Expose safe errors only: the orchestrator interpolates them in fallback notes.
- **D3. Selection and results.** Include the small visibility refactor first to avoid copying the Anthropic special case. Offer a search-only ChatGPT (Codex) picker entry without key prompts. Preserve active/configured visibility and add login-capable fallbacks via metadata, without probing credentials at registration. Honor explicit per-call choice. Return only service-cited HTTP(S) results, deduplicated in citation order and capped at `max_results`. Use title or URL, empty snippet if no sourced excerpt. Do not invent quotes or parse prose links. Omit an optional answer unless its inline attribution remains intact and clickable.
- **D4. Local primary only, at rollout.** Retain the current Git installation and settings during local completion. Only after the checkpoint, update verification and separate user approval, change only `provider` to `openai-codex`, `fallbackProvider` and `fetchProvider` to `firecrawl` in the user's effective config. Preserve Firecrawl URL, keys and unrelated settings. Check `WEB_SEARCH_PROVIDER` precedence. Never silently change the environment.
- **D5. Preserve dispatch.** On default search failure, existing `searchWithFallback` tries the configured different fallback once, with a visible note, actual backend and `details.fallbackFrom`. Never retry on cancellation, explicit override or legitimate zero hits. Missing evidence, incomplete streams, refusals, auth failures and uncited answers are errors, not empty hits. Only treat a positively evidenced successful no-hit response as empty; without such a verified shape, fail closed. Keep interceptor order, Firecrawl v2 search, v1 parsing compatibility and native fetch unchanged.
- **D6. Assurance.** Require negative auth and citation tests, integration checks and independent high-assurance reviews for local completion. Safe activation and fresh Pi routing proof remain required for rollout, not local completion. A fallback success never demonstrates Codex support.
- **D7. Decision Log — 2026-12-20, user-authorized direct amendment.** Previously T04 required the consuming Pi installation, routing change and fresh live verification before completion. The user selected “proceed with that” and “Direct amendment (Recommended)”: complete and independently review local work first, then Implement archives with explicit approval, then Gamemaster runs Dream and makes the explicit-path checkpoint commit. Push, Pi update, activation and live checks move to a separately approved post-checkpoint follow-up. Both T01 attempts, the successful corrected proof, T02 visibility checks, T03 implementation and local checks remain evidence under unchanged requirements. The T04 stale-install finding remains true but blocks rollout only. No local acceptance evidence is invalidated by this order change; still run outstanding reviews and rerun checks affected by further edits. Accepted warning: installed Pi still lacks this provider and will not use Codex until separate rollout. No switch to a working-tree extension or settings change now.

## Out of scope

No `openai` login or paid API substitution, CLI/SDK bridge, standalone or private endpoint client, manual OAuth, new dependency, chat-model switching, Firecrawl migration, global default change or unrelated cleanup. No live call or local configuration change is authorized by this plan.

## Work breakdown and acceptance

- [x] **T01: Prove the route before editing.** Get approval for one subscription-consuming search using a harmless public query and an isolated Pi registry call, with no fallback, session history or local tools. Confirm the built-in provider, API, standard ChatGPT endpoint, `isUsingOAuth(model)`, `getProviderAuthStatus(...).source === "stored"` with configured auth, and `getProvider(...).auth.oauth.isSubscription`. Choose one available concrete registry model, preferably `gpt-6.1-sol` if available in both versions, not a synthesized ID. Do not inspect auth files or obtain token values.
  - Use `streamSimple` with `onPayload` to install only `{type: "web_search"}` while retaining Pi's normal request fields. Ask for a short answer with inline source citations. Inspect `onProviderStreamEvent` through terminal completion and check `.result()`. Look for a completed hosted search action and a final message's `url_citation` with a usable URL on the same successful response. Check `response.output_item.done`, annotations and terminal output as actually emitted. Search progress, consulted sources, Markdown links or HTTP success alone are insufficient.
  - Record only Pi version, model, route/auth verdict, event types, sanitized field shapes and public citation evidence. No IDs, tokens, payload dumps or private queries. If unavailable, denied, ambiguous or missing either proof, stop and report. Ask before any further live attempt or contract change.
- [x] **T02: Share login-aware visibility after T01.** Pin the current Anthropic active/fallback/keyed/hidden and Firecrawl visibility cases. Move the fallback exception in `getVisibleProviderNames` to an optional `ProviderMeta` capability in `providers/types.ts`, set it for Anthropic, and prove no behavior change before adding Codex.
- [x] **T03: Deliver the provider after T02.** In `packages/rpiv-web-tools`, implement `providers/openai-codex.ts` using the proven model and event shapes. Forward aborts, check terminal errors before accepting partial data, and isolate capture per search. Register via `providers/index.ts` and `providers/factory.ts`. Allow a keyless search provider without fabricating an env var. Ensure the picker, schema refresh, help and `--show` describe Pi login without claiming login success or accepting a key. Reuse existing string config fields and routing. Document login, usage, failure cases and the local three-field setup in package docs and architecture guidance. Update the [fork keep-list](../../../wiki/workflows/upstream-sync.md) only after verification, following wiki rules.
- [x] **T04: Verify locally after T03.** Pass the local checks below and the independent Focused, Standards and Spec reviews over the complete direct change. Record the installation gap and pending rollout explicitly. Do not require push, Pi update, settings changes, activation or fresh Pi live routing checks for local completion.

## Verification plan

- Add provider tests with a stub registry and sanitized T01-shaped events. Cover successful search, duplicates, result cap, malformed/missing citations, message-only output, citations without a search, failed/incomplete terminal events after partial output, missing registry/model/login, API key or runtime override, cancellation and credential-safe errors. Assert no direct provider HTTP, key reads, chat history or local tools.
- Exercise the registered tools using isolated nonempty temporary config and mocked Firecrawl. Assert Codex success from a non-Codex chat, no fallback on success, explicit override or abort, a single visible Firecrawl fallback on error, both-error reporting, existing empty-result behavior, picker/enum refresh, unchanged Anthropic behavior and Firecrawl `/v2/scrape` fetch independent of search. Retain the package's existing endpoint and interceptor regressions.
- From the root: `node_modules/.bin/vitest run packages/rpiv-web-tools`, `node_modules/.bin/tsc --noEmit -p tsconfig.base.json`, `node_modules/.bin/biome check --error-on-warnings packages/rpiv-web-tools`, `npm run check:host-provided-deps`, `npm run check:ts-specifiers`, `git diff --check`.
- Use mocks, not deliberate live auth failures, for fallback. Report skipped checks and residual uncertainty.

## Completion order and post-checkpoint follow-up

After local acceptance, Implement requests explicit approval for a local completed archive. After archival, Gamemaster handles Dream and the explicit-path checkpoint commit, excluding unrelated work. This order does not itself authorize a commit or any rollout action.

Only after that checkpoint, with separate user approval for each gated action:

1. Push the checkpoint, then update the existing Git-installed Pi package. Verify the consuming Pi installation actually loads the new provider. If stale, stop before activation and report the gap.
2. Account for XDG and legacy-path fallback and `WEB_SEARCH_PROVIDER` precedence. Preview only the three routing fields and ask separately before changing the effective local config per D4. Never expose settings or secrets.
3. With separate approval for live requests, verify effective routing in fresh Pi: an unqualified `web_search` must have `details.backend = openai-codex`, cited results and no `fallbackFrom`; confirm an ordinary non-intercepted `web_fetch` uses Firecrawl. If blocked by an override, unavailable approval or an old install, report activation as pending, not completed.

## Execution handoff

Read `item.yaml`, this plan and applicable repository instructions in full. Preserve the confirmed scope, non-goals and high assurance. Start with T01 approval, then make the smallest change meeting acceptance. Record verified evidence, failures and skipped checks. Stop for new risk or scope, dependencies, migrations, destructive actions, external writes, installs, production changes, commits or pushes pending explicit approval.
