---
schema_version: 1
episode_id: "2026-12-09-1635-gamemaster-checkpoint-261209-1620-migrate-firecrawl-provider-to-v2-api-direct"
timestamp: "2026-12-09T16:35:59+01:00"
summary: "rpiv-web-tools Firecrawl moved to the v2 API (v2 default URL, search reads data.web with a v1 data[] fallback); verified by tests, a passing completion review, and live fetch and search against the self-hosted v2 instance, then archived as completed (uncommitted, push and pi update pending)."
kind: "gamemaster-checkpoint"
status: "shipped"
work_item: "261209-1620-migrate-firecrawl-provider-to-v2-api"
current: "direct"
topics: ["rpiv-web-tools","firecrawl-v2"]
---

# Gamemaster checkpoint: 261209-1620-migrate-firecrawl-provider-to-v2-api/direct

Date: 2026-12-09
Work item: 261209-1620-migrate-firecrawl-provider-to-v2-api
Status: shipped
In one line: rpiv-web-tools Firecrawl moved to the v2 API (v2 default URL, search reads data.web with a v1 data[] fallback); verified by tests, a passing completion review, and live fetch and search against the self-hosted v2 instance, then archived as completed (uncommitted, push and pi update pending).

## Goal

Make Pi's `web_fetch` and the Firecrawl search fallback work again. The updated self-hosted Firecrawl returns 404 for `/v1` routes, and Firecrawl Cloud retires v1 on 2026-12-10, so `rpiv-web-tools` had to move to the v2 API.

## How we approached it

- Ran Implement in direct mode at low assurance, as a Twin under Gamemaster.
- T01: `providers/firecrawl.ts` default changed to `https://api.firecrawl.dev/v2`, and a new `extractFirecrawlResults` reads an array `data` (v1) or `data.web` (v2), returning `[]` for anything else. Fetch is unchanged. Tests moved to `/v2`, with tests for the v2 shape, the v1 shape, and an unrecognized shape. A mutation check proved the v2-shape test catches a missing `data.web` branch.
- T02: package docs now show `/v2` plus a v1-compatibility note. The `wiki/workflows/upstream-sync.md` keep-list and a `wiki/log.md` entry were written as plan deliverables.
- Asked Gamemaster how to handle T03. The user chose option O1: edit only `baseUrls.firecrawl` in the user config to the `/v2` URL, live-verify the working-tree provider before any commit, and leave push, `pi update`, and the fresh-Pi smoke test for after the checkpoint commit.
- Live check: a throwaway Node script outside the repo imported the working-tree provider and read the key from config in-process. Scrape returned 200 with non-empty markdown, and search returned 200 with 5 results.
- Wrote verification and outcome, ran the archive preflight, and archived the item as completed.

## Key decisions

- **Dual-shape search parsing** - chose to accept v2 `data.web` and v1 `data[]` so older self-hosted instances keep working; rejected rewriting configured `/v1` URLs automatically (plan non-goal).
- **T03 reorder** - chose to live-verify the working tree before commit, with the user's approval; push and `pi update` wait for the checkpoint commit and separate authorization.
- **No CHANGELOG note** - the package CHANGELOG is upstream's and holds no fork-customization notes.

## What did not work

- **Text match on the "Example Domain" heading in the live fetch check** - returned false although the fetch succeeded, because Firecrawl's main-content markdown omits the heading. A future check should assert on the metadata title or non-empty markdown.

## Current state and where we left off

- Shipped/verified: working-tree changes in `packages/rpiv-web-tools` (provider, tests, docs) and the wiki keep-list. The user config `baseUrls.firecrawl` now points at the self-hosted `/v2` URL. The item is archived as completed. Nothing is staged or committed.
- Pending: Gamemaster checkpoint commit, then the push to `origin/main` and `pi update` (separately authorized), then the user's fresh-Pi smoke test. Until `pi update`, the installed copy at `affc19ab` fetches correctly through the `/v2` URL, but its Firecrawl search throws a TypeError on the v2 `data` object.

## Source of truth

- `spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/plan.md`: contract and the T03 Decision Log entry.
- `spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/verification.md`: checks, live results, and requirement coverage.
- `spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/outcome.md`: delivered scope and residual risks.
- `packages/rpiv-web-tools/providers/firecrawl.ts`: `FIRECRAWL_DEFAULT_URL` and `extractFirecrawlResults`.

## Verification

- Done: package tests (413 passed), `npm test` (7140 passed), `npm run check` (exit 0, no files rewritten), decision-codes and file-size checks, `git diff --check`, the T02 `rg` acceptance, completion review PASS with 0 retries, and live v2 scrape and search against the self-hosted instance.
- Not verified yet: Firecrawl Cloud v2 live, and the installed-package path after push and `pi update`.
- Remaining gate violations: none.

## Open questions, blockers, next safe action

- Open/blocked: none. Push and `pi update` are approval-gated by Gamemaster.
- Next safe action: Gamemaster's checkpoint commit, then the authorized push to `origin/main` and `pi update`.

## Dynamic knowledge trail

- wiki/observations.md: Observation (two additions under Live Pi checks).
