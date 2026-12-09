# Plan: Migrate Firecrawl provider to v2 API

Work item: `261209-1620-migrate-firecrawl-provider-to-v2-api`
Status: Planned
Created: 2026-12-09
Updated: 2026-12-09

Assurance: low - one provider file plus tests in a personal fork; the request and response changes are small and documented; rollback is a git revert plus restoring one config URL.

## Goal

Pi's `web_fetch` and the Firecrawl search fallback work again against the updated self-hosted Firecrawl (`https://firecrawl.dgjalic.com`) and Firecrawl Cloud. To do that, `rpiv-web-tools` moves to the Firecrawl v2 API.

## Context

- Symptom (2026-12-09): every `web_fetch` fails with `Firecrawl Fetch API error (404): ... "POST /v1/scrape is not a Firecrawl API endpoint."`
- Cause: the updated self-hosted Firecrawl image no longer serves the v1 routes. Firecrawl Cloud turns v1 off on 2026-12-10 15:00 UTC and returns HTTP 410 after that ([Migrate from v1 to v2](https://docs.firecrawl.dev/migrate-to-v2)).
- Client: `packages/rpiv-web-tools/providers/firecrawl.ts` posts to `${baseUrl}/scrape` and `${baseUrl}/search`. `FIRECRAWL_DEFAULT_URL` is `https://api.firecrawl.dev/v1`. The user config `~/.config/rpiv-web-tools/config.json` has `baseUrls.firecrawl = https://firecrawl.dgjalic.com/v1`, and Firecrawl is both `fetchProvider` and `fallbackProvider`. `FIRECRAWL_API_URL` is not set in the shell environment.
- Live probe against the self-hosted instance (2026-12-09):

| Request | Result |
| --- | --- |
| `POST /v1/scrape` | 404 NOT_FOUND |
| `POST /v1/search` | 404 NOT_FOUND |
| `POST /v2/scrape` `{url, formats:["markdown"]}` | 200, `{success, data:{markdown, metadata}}`, same shape as v1 |
| `POST /v2/search` `{query, limit}` | 200, `{success, data:{web:[{url,title,description}]}}` |

- Migration guide facts that apply here: the base URL changes from `/v1` to `/v2` and paths stay the same; search results move from `data` to `data.web`; the default search `limit` changes from 5 to 10 (the client always sends `limit`, so nothing changes). Scrape with `formats:["markdown"]` is unchanged.
- Upstream `juicesharp/rpiv-mono` 2.16.0 still hardcodes `https://api.firecrawl.dev/v1`, so there is no upstream fix to merge yet.
- Installed copy: Pi loads `git:git@github.com:GyroZepelix/rpiv-mono-selfhost-firecrawl@main` into `~/.pi/agent/git/github.com/GyroZepelix/rpiv-mono-selfhost-firecrawl` (at `affc19ab`, the same as this checkout).

## Requirements

- R1: `FIRECRAWL_DEFAULT_URL` becomes `https://api.firecrawl.dev/v2`. The cloud-host detection keeps working because it compares hostnames only.
- R2: Firecrawl search reads results from `data.web` and falls back to `data` when `data` is an array (v1 shape), so older self-hosted instances still work. Any other shape yields an empty result list, never a thrown `TypeError`.
- R3: Fetch keeps its current request body and response handling. Its endpoint comes from the configured base URL as before.
- R4: Tests, docs, and the `/web-tools` prompt default show `/v2` as the default and in examples. One test covers each search response shape (v2 `data.web` and v1 `data[]`).
- R5: The fork's upstream-sync wiki page records the new default and the dual-shape search parsing as a fork customization to keep during upstream merges.
- R6: After the approved push and package update, the user config `baseUrls.firecrawl` changes to `https://firecrawl.dgjalic.com/v2`. A live `web_fetch` and a forced Firecrawl search both succeed.

## Out of scope

- Rotating the self-hosted Firecrawl API key (declined this round).
- Changes to the Firecrawl server on `himmel-oracle`, and the wiki in `home-server-management`.
- Auditing other Firecrawl consumers (for example Hermes).
- Automatic rewriting of a configured `/v1` URL to `/v2`.
- Other v2 features (json formats, crawl, map, extract) and an upstream PR to `juicesharp/rpiv-mono`.

## Work breakdown

- [x] T01: Migrate the provider to v2 with dual-shape search parsing
  - Depends on: none
  - Scope: in `providers/firecrawl.ts`, change the default URL and the `FirecrawlSearchResponse` type, and make search normalization accept `data.web` or an array `data`. Update the existing tests whose URLs assume `/v1`, and add the two search-shape tests.
  - Expected areas: `packages/rpiv-web-tools/providers/firecrawl.ts`, `packages/rpiv-web-tools/index.test.ts`, `packages/rpiv-web-tools/web-tools.anthropic.test.ts`
  - Acceptance: R1 to R3 hold, and the package tests pass.
  - Verification: `npx vitest run packages/rpiv-web-tools`
- [x] T02: Update docs and fork memory
  - Depends on: T01
  - Scope: change the `/v1` defaults and examples in the package docs to `/v2`, and add a short CHANGELOG note if the fork keeps one for its customizations. Update `wiki/workflows/upstream-sync.md` (endpoint default plus the new customization) and follow `wiki/AGENTS.md` for log and index steps.
  - Expected areas: `packages/rpiv-web-tools/docs/providers.md`, `packages/rpiv-web-tools/docs/self-hosted.md`, `packages/rpiv-web-tools/README.md` if it mentions the default, `.rpiv/guidance/packages/rpiv-web-tools/architecture.md` if it mentions v1, `wiki/workflows/upstream-sync.md`
  - Acceptance: `rg -n "firecrawl.dev/v1|:3002/v1" packages/rpiv-web-tools wiki .rpiv` returns only deliberate v1-compatibility references.
  - Verification: the `rg` check above, plus `npm run check`
- [x] T03: Roll out locally (approval-gated; reordered 2026-12-09, see Decision Log. In-item part done: config edit plus live working-tree verification. Push and `pi update` follow Gamemaster's checkpoint commit outside this item, and the user runs the fresh-Pi smoke test.)
  - Depends on: T02
  - Scope: after explicit approval, commit and push to `origin/main`, then run `pi update` (or the package-specific form) so `~/.pi/agent/git/.../rpiv-mono-selfhost-firecrawl` reaches the new commit. Edit `baseUrls.firecrawl` in `~/.config/rpiv-web-tools/config.json` to `/v2` without printing the file's API key. Restart Pi.
  - Acceptance: R6 holds.
  - Verification: in a fresh Pi session, `web_fetch` on `https://example.com` returns markdown, and a search with `provider: "firecrawl"` returns results.

## Acceptance criteria

- `web_fetch` returns page markdown through the self-hosted Firecrawl with no 404.
- `web_search` with the Firecrawl provider returns non-empty results from a v2 instance, and a v1-shaped response in tests still parses.
- The full repository check and the test suite pass.

## Verification plan

- `npx vitest run packages/rpiv-web-tools`
- `npm test`
- `npm run check` (note: it runs `biome check --write`, so review any formatting changes it makes)
- The manual T03 checks after rollout.

## Risks and blockers

- `npm run check` rewrites files through `biome --write`. Review the diff before committing.
- Any config edit or debug output must keep `apiKeys.firecrawl` unprinted. A broad redaction filter missed this nested key during diagnosis.

## Progress

- [x] Planning complete and confirmed.
- [x] Implementation: T01 to T03 done under the reordered T03 (see Decision Log).
- [x] Verification: T01 and T02 checks plus the T03 live working-tree checks passed (see `verification.md`). The post-`pi update` fresh-Pi smoke test is left to the user.

## Decision Log

- 2026-12-09 - T03 reorder (approved by the user, option O1, relayed by Gamemaster). Old contract: commit and push to `origin/main`, run `pi update`, edit `baseUrls.firecrawl`, then verify in a fresh Pi session. New contract: edit only `baseUrls.firecrawl` in `~/.config/rpiv-web-tools/config.json` to `https://firecrawl.dgjalic.com/v2`, then live-verify the working-tree `FirecrawlProvider` against that URL before any commit. The push to `origin/main` and `pi update` happen after Gamemaster's checkpoint commit and need separate authorization. The user runs the post-update fresh-Pi smoke test. Effect on R6: the config URL change and the live fetch and search are proven against the working tree. Confirmation through the installed package depends on the later push, `pi update`, and user smoke test. No requirement other than this R6 sequencing changed, and T01 and T02 evidence is unaffected.

## Execution handoff

Use PI Agent in a fresh session in this repository with this prompt:

```text
Read spec/active/261209-1620-migrate-firecrawl-provider-to-v2-api/plan.md and item.yaml completely, plus AGENTS.md files that apply.
Implement T01 and T02 as the smallest coherent change at the recorded low assurance level, preserving Requirements and Out of scope.
Run the Verification plan and record only verified evidence, failures, and skipped checks.
Stop and ask before T03's commit, push, pi update, and config edit, and before any dependency, external write, or scope expansion.
Never print the Firecrawl API key from ~/.config/rpiv-web-tools/config.json.
```

## Proposed durable knowledge updates

- `wiki/workflows/upstream-sync.md`: the Firecrawl endpoint default is `https://api.firecrawl.dev/v2`; search parsing accepts `data.web` and v1 `data[]` as a fork customization (applied in T02, after implementation).

## Quick fix

Changing `baseUrls.firecrawl` to `https://firecrawl.dgjalic.com/v2` before T01 lands restores `web_fetch` right away (scrape shape is unchanged). The Firecrawl search fallback stays broken until T01 ships.
