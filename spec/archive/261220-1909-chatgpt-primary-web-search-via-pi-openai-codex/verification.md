# Verification: ChatGPT primary web search via Pi openai-codex

Work item: `261220-1909-chatgpt-primary-web-search-via-pi-openai-codex`
Date: 2026-12-20

## Environment

Direct, high assurance (subscription credentials, billing route, citation and fallback integrity). Starting HEAD `7237f09035853bad4a1eba5be25d7bb78637e49c`. Pi 1.10.0 installed; repository Pi 1.4.0. Both catalogs include `gpt-6.1-sol`. Only this evidence file was added during the attempt; existing planning and unrelated changes preserved.

## Commands and checks

| Check | Result | Evidence |
| --- | --- | --- |
| `uv run --offline spec/scripts/manage-spec-item.py` (`resolve --help`, `validate --help`, `--root . resolve --item 261220-1909-chatgpt-primary-web-search-via-pi-openai-codex --status planned`) | Pass | Protocol 2.2.1, planned, direct. |
| T01: `node --input-type=module` isolated Pi registry probe, one approved public Node.js release search | **Inconclusive — stop** | Built-in-only `ModelRuntime.create({modelsPath:null,allowModelNetwork:false})`, `ModelRegistry.streamSimple`, SSE, zero retries, single user message, no local tools/history/fallback. `onPayload` confirmed route, streaming and no storage, installed only `web_search`. `.result().stopReason` was `stop`. |

`validate --item <id>` and `validate --operational` passed separately after the helper rejected combining those modes. `git diff --check` passed; `git diff --cached --quiet` confirmed no staged changes.

## Requirement coverage

| Requirement | Evidence | Status |
| --- | --- | --- |
| T01 subscription route | Available built-in `openai-codex` / `openai-codex-responses`, `gpt-6.1-sol`, standard ChatGPT backend on provider and model; stored, configured, `isUsingOAuth` and OAuth subscription metadata true, OAuth-only provider. | Pass |
| T01 hosted search | `response.web_search_call.in_progress`, `.searching`, `.completed`; `response.output_item.done` had a completed `web_search_call` with `action.type=search`, query string and queries array. `response.completed` had completed status without error or incomplete details. | Pass |
| T01 final structured citation with usable URL on that response | `response.output_text.annotation.added` and the completed assistant `response.output_item.done` (`phase=final_answer`, `output_text.annotations`) showed one `url_citation` with string URL and title and integer offsets. No items were captured from terminal `response.output`. The sanitizer emitted no public URL and did not independently record HTTP(S) validity. A string field alone cannot establish a usable official citation. | **Unproven** |

## Review findings

No implementation diff or completion gate; no reviews or retries.

## Failures and skipped checks

D1 blocked T02–T04. No second attempt, provider edits, package checks, activation, live fetch or other live verification. All tasks remain unchecked. No raw events, answer, credentials or private data retained.

## Unverified areas

The citation may have been valid outside the probe's narrow official-path allowlist; the sanitized evidence cannot distinguish that from an unusable URL. **Next action:** obtain separate approval for one new isolated T01 public search that independently records parsed HTTP(S) validity and official host, and sanitizes the public citation without relying on a fixed list of release paths. Do not start provider work before proof passes.

## Resumed T01 — separately approved corrected probe

**Pass.** Re-resolved the same planned item and HEAD. Repeated the single approved isolated Node.js release query via `node --input-type=module`, Pi 1.10.0, `gpt-6.1-sol`, with the same passing built-in route and stored subscription OAuth checks, SSE, zero retries, no fallback, history, local tools or external fetch. The corrected probe parsed HTTP(S) validity and checked host before sanitizing the path.

One `response.created` matched `response.completed` (status completed, no error/incomplete details, output `[]`); `.result().stopReason` was `stop`. `response.output_item.done` carried a completed `web_search_call` with `action.type=search`, then reasoning, then a completed assistant message with `phase=final_answer`, `output_text.annotations` containing one `url_citation` with title and integer offsets. Both this annotation and `response.output_text.annotation.added` had valid HTTPS and official host `nodejs.org` (sanitized `https://nodejs.org/en/blog/[path]/[path]`). No specific path required. Search progress alone and the empty terminal output are not the citation evidence. D1 cleared before any source edits.

## T02–T04 attempt — stopped at the installation preflight

Baseline remains `7237f09035853bad4a1eba5be25d7bb78637e49c` (verified ancestor, no staged paths). Existing planning, backlog and handoff files preserved. Direct work remains planned with all checkboxes unchanged.

- T02: pinned Firecrawl alongside the existing Anthropic visibility cases; added `ProviderMeta.usesPiLogin` and moved the fallback exception to metadata. The same 8 visibility tests passed before and after the refactor, before Codex registration.
- T03: implemented the keyless Codex provider, registration, login-aware picker/schema/show, cancellation handling, docs, architecture guidance and tests. The provider checks the available registry model's identity: the two inspected Pi versions preserve built-in model references but rebuild composed `models.json` entries. A separate offline, in-memory dummy-auth check confirmed the built-in snapshot identity and absence of header overrides on both versions. No package default, Firecrawl or interceptor changes.
- Changed under `packages/rpiv-web-tools/`: `providers/{anthropic,factory,index,types,openai-codex}.ts`, `web-tools.ts`, `index.test.ts`, `web-tools.{anthropic,openai-codex}.test.ts`, `README.md`, `docs/{configuration,providers,tools}.md`. Also `.rpiv/guidance/packages/rpiv-web-tools/architecture.md` and this evidence file. The Codex provider and Codex test are new untracked source files.

| Check | Result | Evidence |
| --- | --- | --- |
| `node_modules/.bin/vitest run packages/rpiv-web-tools/web-tools.anthropic.test.ts packages/rpiv-web-tools/index.test.ts -t 'provider enum\|provider schema tracks'` | Pass | 8/8 selected both before and after T02. |
| `node_modules/.bin/vitest run packages/rpiv-web-tools` | Pass | 461 tests, 10 files. Includes negative route/citation cases, isolated registration, mock Firecrawl search/fetch, override, cancellation, fallback, existing endpoint and interceptor regressions. |
| `node_modules/.bin/tsc --noEmit -p tsconfig.base.json` | Pass | No diagnostics. |
| `node_modules/.bin/biome check --error-on-warnings packages/rpiv-web-tools` | Pass | 32 files. |
| `npm run check:host-provided-deps` and `npm run check:ts-specifiers` | Pass | No dependency or specifier violations. |
| `git diff --check`, `git diff --cached --quiet`, `git merge-base --is-ancestor 7237f09035853bad4a1eba5be25d7bb78637e49c HEAD` | Pass | No whitespace errors, no staged work; provenance intact. |
| `PI_OFFLINE=1 node --input-type=module` using installed Pi 1.10.0 `SettingsManager` and `DefaultPackageManager.resolve` with missing sources skipped | **Blocked** | One enabled user-scope `rpiv-web-tools/index.ts` resolves to the fork's separate Git install, not this checkout. It lacks `providers/openai-codex.ts` and neither installed registry nor factory references Codex. |

**T04 activation pending.** No installs, settings changes, T04 live search or live fetch. No fallback success is counted as Codex proof. Effective XDG/legacy routing and `WEB_SEARCH_PROVIDER` precedence still need checking before any approved edit. Keep-list update awaits verification. Direct completion reviews (Focused, Standards, Spec) not reached; zero review retries. No backlog candidates.

**Next action:** have the consuming Pi installation load the verified provider, then repeat the offline installation check. Only then preview the three routing fields and request separate approval before editing local config or making a live `web_fetch`.

## Resumed under D7 — local acceptance only

The user authorized moving rollout after the checkpoint. The two T01 attempts and prior interruption above are historical; the successful corrected probe and all local T02–T04 checks remain applicable because the commands, implementation, dependencies, configuration and local acceptance scope did not change. The offline installation finding still blocks **activation**, not local acceptance. The Git install and settings remain untouched. Re-resolved direct `planned` at the same HEAD. Updated `wiki/workflows/upstream-sync.md` and `wiki/log.md` after the local checks. No new live calls.

### Final local evidence and reviews

Local T01–T04 **pass** under D7. The corrected T01 proof, T02 before/after checks, T03 changes and T04 suite/results above stand. Verified HEAD still equals the starting ancestor and the index is unstaged. Inspected the complete scoped diff against `7237f090`, including full untracked provider, tests, planning, research and evidence files separately. Rechecked `git diff --check` and whitespace on the new files. Unrelated backlog and handoff remain unchanged.

| Independent review | Verdict | Coverage |
| --- | --- | --- |
| Focused | PASS | Subscription and request route checks, isolated capture, errors, aborts, citation and fallback integration. |
| Standards | PASS | Applicable instructions and architecture, safety, regression tests, provider contracts and documentation. |
| Spec | PASS | D1–D7, local acceptance and evidence, non-goals and rollout separation. |

No blocking or non-blocking findings, corrections or review retries. Reviewers inspected current file contents and relied on supplied Git and executable evidence rather than rerunning commands. Standards read `index.test.ts` in part; the only diff there is the picker-order expectation, separately checked against the passing suite. No missing local evidence.

**Pending separately:** the Git-installed extension does not yet include this provider. Following the local archive and Gamemaster checkpoint, push, Pi update, effective routing changes and fresh search/fetch checks require separate approvals. No local activation is claimed. Reverify model identity and raw event shapes when upgrading Pi. No backlog candidates.
