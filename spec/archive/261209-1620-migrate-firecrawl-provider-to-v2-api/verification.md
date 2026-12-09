# Verification: Migrate Firecrawl provider to v2 API

Work item: `261209-1620-migrate-firecrawl-provider-to-v2-api`
Date: 2026-12-09

## Environment

- Mode: direct. Assurance: low (inherited from `plan.md`).
- Starting boundary: `HEAD` `affc19abc1728f01c30643383cc5d0e1e281e4a5`; all T01/T02 changes are unstaged working-tree edits.
- Unrelated user work left untouched: `spec/backlog.md` (modified), `spec/handoffs/2026-11-30-from-library-of-alexandria-configurable-question-cap.md` (untracked).
- Changed paths (T01, T02):
  - `packages/rpiv-web-tools/providers/firecrawl.ts`: default URL `/v2`; `FirecrawlSearchResponse.data` typed as `[] | { web?: [] }`; new `extractFirecrawlResults` (array `data`, then `data.web`, else `[]`).
  - `packages/rpiv-web-tools/index.test.ts`: Firecrawl URLs `/v1` to `/v2`; matrix and configurable-URL fixtures use the v2 `data.web` shape; new tests for v2 `data.web`, v1 `data[]`, and an unrecognized shape (no results).
  - `packages/rpiv-web-tools/web-tools.anthropic.test.ts`: Firecrawl fetch-provider URLs `/v1` to `/v2`.
  - `packages/rpiv-web-tools/docs/self-hosted.md`, `packages/rpiv-web-tools/docs/providers.md`: `/v2` defaults and examples, plus a short v2/v1-compatibility note in `self-hosted.md`.
  - `wiki/workflows/upstream-sync.md`: `/v2` default and dual-shape search parsing listed as fork customizations to keep.
  - `wiki/log.md`: update entry for the durable wiki change (per `wiki/AGENTS.md`).
- Not changed: `packages/rpiv-web-tools/README.md` and `.rpiv/guidance/packages/rpiv-web-tools/architecture.md` (they did not mention `/v1`). There is no CHANGELOG note because `packages/rpiv-web-tools/CHANGELOG.md` is upstream's and has no fork-customization entries.

## Commands and checks

| Check | Result | Evidence |
| --- | --- | --- |
| `npx vitest run packages/rpiv-web-tools` | Pass | 9 files, 413 tests |
| Mutation: remove the `data.web` branch | Expected failure | "parses v2 search results from data.web" failed (1 of 413); source restored afterward |
| `npm test` | Pass | 312 files, 7140 tests |
| `npm run check` | Pass (exit 0) | biome "No fixes applied"; 3 pre-existing infos in `packages/rpiv-pi` test files; hashes of modified and untracked files and `git status` unchanged before and after, so no file was reformatted |
| `npm run check:decision-codes`, `npm run check:file-sizes` | Pass | OK |
| `git diff --check` | Pass | clean |
| T03 config edit: textual replace of the single `baseUrls.firecrawl` value, JSON parse equality check on all other keys | Pass | `jq .baseUrls` shows firecrawl `.../v2`; apiKeys never printed |
| T03 live: throwaway `/tmp/fc-live/live.mts` (outside repo) imports working-tree `providers/firecrawl.ts`, key read from config in-process | Pass | `POST /v2/scrape` 200: fetch of `https://example.com` returned 958 chars of non-empty markdown, title "Example Domain". `POST /v2/search` 200: 5 results, all with URLs |
| `rg -n "firecrawl.dev/v1\|:3002/v1" packages/rpiv-web-tools wiki .rpiv` | Pass | Only hit: `wiki/dreams/by-spec/261025-0741-...md:28`, an append-only historical checkpoint ledger, deliberately unchanged |

## Requirement coverage

| Requirement | Evidence | Status |
| --- | --- | --- |
| R1 | `FIRECRAWL_DEFAULT_URL = https://api.firecrawl.dev/v2`; cloud hostname is still derived from it; cloud-key tests (`:443/v2`, trailing-dot host) pass | Met |
| R2 | `extractFirecrawlResults` plus the three shape tests; mutation check | Met |
| R3 | Fetch body and handling unchanged; `/scrape` tests pass against configured `/v2` and default URLs | Met |
| R4 | Tests and docs use `/v2`; the prompt default uses `FIRECRAWL_DEFAULT_URL`; one test each for the v2 and v1 shapes | Met |
| R5 | `wiki/workflows/upstream-sync.md` Firecrawl bullets; `wiki/log.md` entry | Met |
| R6 | `baseUrls.firecrawl` is now `https://firecrawl.dgjalic.com/v2` (checked with `jq .baseUrls` only; file mode still 0600; JSON check showed no other key changed). Live working-tree provider: fetch and search both succeed (see T03 live checks). The installed-package path waits on push and `pi update` after the checkpoint commit, and the user runs the fresh-Pi smoke test (plan Decision Log) | Met for working tree; installed-package confirmation pending |

## Review findings

- Completion review (low assurance, one gate): `fc-v2-completion-review`, verdict PASS, no blocking or non-blocking findings, 0 retries.

## Failures and skipped checks

- None. Skipped by decision: commit, push, `pi update`, and the fresh-Pi smoke test (plan Decision Log, 2026-12-09).

## Unverified areas

- Firecrawl Cloud (`api.firecrawl.dev/v2`) was not exercised live; only the self-hosted v2 instance was.
- The installed Pi package still runs `affc19ab` (v1 default, v1-only search parsing) until push and `pi update`. Until then, `web_fetch` works through the `/v2` config URL, but Firecrawl search through the installed copy fails: the old code calls `.map` on the v2 `data` object and throws a TypeError.
