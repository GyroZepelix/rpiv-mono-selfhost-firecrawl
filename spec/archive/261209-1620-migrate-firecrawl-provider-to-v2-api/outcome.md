# Outcome: Migrate Firecrawl provider to v2 API

Work item: `261209-1620-migrate-firecrawl-provider-to-v2-api`
Disposition: completed
Date: 2026-12-09

## Delivered scope

- T01: `packages/rpiv-web-tools/providers/firecrawl.ts` defaults to `https://api.firecrawl.dev/v2`, and Cloud hostname detection is unchanged. Search reads v2 `data.web`, falls back to a v1 `data[]` array, and returns no results for any other shape. Fetch is unchanged. Tests in `index.test.ts` and `web-tools.anthropic.test.ts` use `/v2`, with one test for each search shape plus one for an unrecognized shape.
- T02: `docs/self-hosted.md` and `docs/providers.md` show `/v2` defaults and examples, plus a short v2/v1-compatibility note. `wiki/workflows/upstream-sync.md` records the `/v2` default and the dual-shape parsing as fork customizations, and `wiki/log.md` has an entry for it.
- T03, reordered with user approval (plan Decision Log): only `baseUrls.firecrawl` in `~/.config/rpiv-web-tools/config.json` changed, to `https://firecrawl.dgjalic.com/v2`. The working-tree provider was then verified live against that instance.

## Deviations from plan

- T03 order: the live verification ran against the working tree before any commit. The push to `origin/main` and `pi update` follow Gamemaster's checkpoint commit under separate authorization, and the user runs the fresh-Pi smoke test.
- There is no CHANGELOG note, because the package CHANGELOG is upstream's and holds no fork-customization notes. The plan made the note conditional on one existing.

## Verification summary

See `verification.md`.
- `npx vitest run packages/rpiv-web-tools`: 413 passed. A mutation check confirmed that the v2-shape test catches a missing `data.web` branch.
- `npm test`: 7140 passed. `npm run check`: exit 0, no files reformatted. `check:decision-codes`, `check:file-sizes`, and `git diff --check` are clean.
- T02 `rg` acceptance: the only remaining `/v1` hit is an append-only historical Dream ledger.
- Live, against the self-hosted v2 instance: `POST /v2/scrape` returned 200 with 958 chars of markdown for `https://example.com`. `POST /v2/search` returned 200 with 5 results.
- Completion review: PASS, 0 retries.

## Retained, reverted, or transferred work

- All repository changes stay in the working tree, unstaged and uncommitted, waiting for Gamemaster's checkpoint commit.
- Push, `pi update`, and the fresh-Pi smoke test move to the post-checkpoint flow.

## Residual risks

- Until the push and `pi update`, the installed Pi package (`affc19ab`) still has v1-only search parsing. With the `/v2` config URL, `web_fetch` works, but a Firecrawl search through the installed copy throws a TypeError.
- Firecrawl Cloud v2 was not exercised live. Its response shape is covered only by the migration guide and the tests.

## Follow-up work items

Backlog candidates (not added): none.

## Source references

- `spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/plan.md`
- `spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/verification.md`
- `packages/rpiv-web-tools/providers/firecrawl.ts`, `packages/rpiv-web-tools/index.test.ts`, `packages/rpiv-web-tools/web-tools.anthropic.test.ts`
- [Firecrawl: Migrate from v1 to v2](https://docs.firecrawl.dev/migrate-to-v2)

## Wiki updates

- `wiki/workflows/upstream-sync.md`: Firecrawl bullets updated for the `/v2` default and the dual-shape search parsing.
- `wiki/log.md`: entry dated 2026-12-09.
- Stale-status sweep: 0 hits, so no fixes were needed.
