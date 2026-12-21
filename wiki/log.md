# Wiki Log

## [2026-12-21] update | Configurable question cap

- Inputs: `packages/rpiv-ask-user-question/ask-user-question.ts`, `config.ts`, `tool/types.ts`, `tool/validate-questionnaire.ts` and tests for `261221-1151-configurable-ask-user-question-cap-with-default-4`.
- Wiki pages changed: `wiki/workflows/upstream-sync.md`, `wiki/issues/agent-explanation-only-in-thinking-before-ask-user-question.md`, `wiki/log.md`.
- Verification: the package suite passed with 4 as the default and 15 as the configurable ceiling. The guard remains independent of the schema.

## [2026-12-20] update | Codex registry compatibility

- Inputs: `packages/rpiv-web-tools/providers/openai-codex.ts`, its registry regression tests and a live working-tree `web_search` check with normal Pi 1.10.0 model configuration.
- Wiki pages changed: `wiki/conventions/web-tools-verification.md`, `wiki/workflows/upstream-sync.md`, `wiki/log.md`.
- Verification: the unrelated-model regression failed before the fix and passed afterward. The live tool returned a cited result via `openai-codex` without fallback.

## [2026-12-20] dream | Web tools verification

- Trigger: Gamemaster checkpoint for `261220-1909-chatgpt-primary-web-search-via-pi-openai-codex/direct`.
- Inputs: archived Firecrawl v2 and Codex verification, the two approved Codex probes and offline Pi package resolution.
- Wiki pages changed: `wiki/conventions/web-tools-verification.md`, `wiki/observations.md`, `wiki/index.md`. The episode is discoverable through `wiki/dreams/episodes.jsonl`.
- Disposition: MOVE `wiki/observations.md` "provider change from the working tree before pushing" - a second Git-install mismatch corroborated the distinction between local provider proof and installed routing.
- Verification: compare the new guidance with both verification records; run the snapshot gate and memory safety scan.

## [2026-12-20] update | ChatGPT search fork keep-list

- Trigger: preserve subscription-only Codex search and shared login-aware visibility across upstream merges.
- Inputs: `packages/rpiv-web-tools/providers/openai-codex.ts`, `web-tools.ts`, package tests and verification for item `261220-1909-chatgpt-primary-web-search-via-pi-openai-codex`.
- Wiki pages changed: `wiki/workflows/upstream-sync.md`, `wiki/log.md`.
- Verification: checked the keep-list against the local implementation, passing package suite and isolated Pi search proof. No deployment or activation is implied.

## [2026-12-20] research | Pi ChatGPT subscription routes and search evidence

- Trigger: compare Pi's Codex and direct ChatGPT logins for hosted web search.
- Inputs: Pi 1.4.0 and 1.10.0 provider, registry and catalog sources, OpenAI documentation, Pi issues and extension READMEs linked in the research page.
- Wiki pages changed: `wiki/research/pi-chatgpt-search.md`, `wiki/index.md`, `wiki/log.md`.
- Verification: compared the local adapters and catalog entries with published documentation. User reports are labeled separately. No account-specific search was tested.

## [2026-12-09] dream | Gamemaster checkpoint for the Firecrawl v2 migration

- Trigger: `/dream` run after Gamemaster checkpoint: 261209-1620-migrate-firecrawl-provider-to-v2-api/direct.
- Inputs: the implementing session and `spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/` (plan, verification, outcome).
- Wiki pages changed: `wiki/observations.md` (two new observations under Live Pi checks). The run's episode is discoverable through `wiki/dreams/episodes.jsonl`.
- Verification: re-read the changed files, ran the metrics gate against the pre-write snapshot, and ran the memory safety scan.
- Notes: no dynamic guidance was admitted. The Firecrawl keep-list bullets were already written by the item's T02. No lint-queue entries were added.

## [2026-12-09] update | Firecrawl v2 endpoint keep-list

- Trigger: spec item `261209-1620-migrate-firecrawl-provider-to-v2-api` moved `rpiv-web-tools` Firecrawl to the v2 API after the self-hosted instance started returning 404 for `/v1` routes.
- Inputs: `packages/rpiv-web-tools/providers/firecrawl.ts`, `packages/rpiv-web-tools/index.test.ts`, and the item's `plan.md`.
- Wiki pages changed:
  - `wiki/workflows/upstream-sync.md`: the Firecrawl default endpoint is now `https://api.firecrawl.dev/v2`, and the dual-shape search parsing (`data.web` plus v1 `data[]`) is a fork customization to preserve.
- Verification: re-read the changed page against the provider source and its tests.

## [2026-11-22] dream | Gamemaster checkpoint for the Termux install fix

- Trigger: `/dream` run after Gamemaster checkpoint: 261122-1316-make-fork-installable-on-termux-android/direct.
- Inputs: the implementing session and `spec/archive/261122-1316-make-fork-installable-on-termux-android/` (plan, verification, outcome).
- Wiki pages changed: `wiki/observations.md` (new Termux install checks section with one observation). The run's episode is discoverable through `wiki/dreams/episodes.jsonl`.
- Verification: re-read the changed files, ran the metrics gate against the pre-write snapshot, and ran the memory safety scan.
- Notes: no dynamic guidance was admitted. The keep-list bullet already exists in `wiki/workflows/upstream-sync.md`. No lint-queue entries were added.

## [2026-11-22] update | Optional voice native modules keep-list

- Trigger: spec item `261122-1316-make-fork-installable-on-termux-android` moved `decibri` and `sherpa-onnx-node` to `optionalDependencies` in `rpiv-voice` so that the fork installs on Termux (npm `os: android`).
- Inputs: `packages/rpiv-voice/package.json`, `package-lock.json`, and the item's `plan.md` and `verification.md`.
- Wiki pages changed:
  - `wiki/workflows/upstream-sync.md`: added the optional voice native modules and their lockfile `optional` flags to the fork customizations to preserve, with the revert condition.
- Verification: re-read the changed page against the changed manifest and lockfile entries.

## [2026-11-20] dream | Gamemaster checkpoint for the Anthropic web search provider

- Trigger: `/dream` run after Gamemaster checkpoint: 261120-2305-anthropic-web-search-provider-for-rpiv-web-tools/direct.
- Inputs: the implementing session, `spec/archive/261120-2305-anthropic-web-search-provider-for-rpiv-web-tools/` (plan, verification, outcome), `packages/rpiv-web-tools/` changes, the T04 live-check observations.
- Wiki pages changed: `wiki/observations.md` (new, two live-check observations), `wiki/index.md` (observations route). The run's episode is discoverable through `wiki/dreams/episodes.jsonl`.
- Verification: re-read changed files, ran the metrics gate against the pre-write snapshot, ran memory safety scan.
- Notes: no dynamic guidance admitted; the provider contract already lives in `.rpiv/guidance/packages/rpiv-web-tools/architecture.md` and the upstream-sync keep-list. No lint-queue entries.

## [2026-11-20] update | Anthropic web search provider keep-list

- Trigger: spec item `261120-2305-anthropic-web-search-provider-for-rpiv-web-tools` added a fork-only Anthropic search provider, search fallback, and `fetchProvider` to `rpiv-web-tools`.
- Inputs: `packages/rpiv-web-tools/providers/anthropic.ts`, `providers/types.ts`, `providers/factory.ts`, `providers/index.ts`, `providers/config.ts`, `web-tools.ts`, and their tests; the item's `plan.md`.
- Wiki pages changed:
  - `wiki/workflows/upstream-sync.md`: added the Anthropic provider and its orchestrator, config, test, and doc changes to the fork customizations to preserve.
- Verification: re-read the changed page against the changed source paths.

## [2026-11-07] update | visible-context prompt guideline

- Trigger: live guard tests showed long explanations before `ask_user_question` slip into thinking. The user asked for a structural prompt rule in the fork's default guidelines.
- Wiki pages changed:
  - `wiki/issues/agent-explanation-only-in-thinking-before-ask-user-question.md`: added the guideline, the live-test evidence (session lines 245, 247, 253, 257), and the revert note.
  - `wiki/workflows/upstream-sync.md`: added the guideline to the fork customizations.
- Verification: re-read the changed pages.

## [2026-11-07] update | ask_user_question visible-context guard

- Trigger: the issue recurred in an audio-pipeline session. The root cause was confirmed and spec item `261107-1756-ask-user-question-visible-context-guard` added a fork workaround.
- Inputs:
  - session log lines 29, 56, 82, 94, and 98;
  - Anthropic progress-update docs;
  - pi-ai `anthropic-messages.js`;
  - Claude Code #97504 and #96288, VS Code #342814, t3code #18355;
  - the new guard source in `packages/rpiv-ask-user-question`.
- Wiki pages changed:
  - `wiki/issues/agent-explanation-only-in-thinking-before-ask-user-question.md`: status changed from informational to workaround implemented; added the root cause, new evidence, the workaround, and the revert condition.
  - `wiki/workflows/upstream-sync.md`: added the guard to the fork customizations to preserve.
  - `wiki/index.md`: renamed the section to Issues and workarounds and updated the entry.
- Verification: re-read the changed pages and checked their relative links.

## [2026-10-25] query | Noticed issue: agent explanation only in thinking

- Trigger: the user asked to analyze a session where the agent claimed it had shown file paths but had not, and to file the result as an informational issue.
- Inputs: session log `~/.pi/agent/sessions/--Users-dgjalic-Documents-1-Projects-12-devops-home-server-management--/2026-10-25T09-35-57-819Z_01a1726a-b37b-7561-9ce3-6671d5134477.jsonl` (lines 129 to 157).
- Wiki pages changed:
  - `wiki/issues/agent-explanation-only-in-thinking-before-ask-user-question.md`: new page, status informational only.
  - `wiki/index.md`: added the Noticed issues section.
- Verification: re-read the changed files and checked the relative link.
- Notes: no fix decided. The operator is monitoring the agent.

## [2026-10-25] dream | Upstream v2.15.0 sync checkpoint

- Trigger: `/dream` run after "Gamemaster checkpoint: 261025-0741-merge-upstream-v2-15-0-and-verify-fork-behavior/direct".
- Inputs:
  - The current conversation.
  - `spec/archive/261025-0741-merge-upstream-v2-15-0-and-verify-fork-behavior/` (plan, verification, outcome) and `spec/archive/260910-1057-resolve-upstream-2-9-merge-and-verify-fork-behavior/plan.md`.
  - `packages/rpiv-web-tools/web-tools.ts`, `packages/rpiv-web-tools/index.test.ts`, and `.rpiv/guidance/packages/rpiv-web-tools/architecture.md`.
- Wiki pages changed:
  - `wiki/index.md`: bootstrapped with the generic Dream routes, with user approval via Gamemaster, and given a workflows route.
  - `wiki/workflows/upstream-sync.md`: new page.
  - `wiki/dreams/MEMORY.md`: new file.
  - `wiki/log.md`: new file.
  - `wiki/dreams/<episode>.md` and `wiki/dreams/episodes.jsonl`.
  - `wiki/dreams/by-spec/261025-0741-merge-upstream-v2-15-0-and-verify-fork-behavior.md`.
- Verification: re-read the changed files, checked relative links, ran the memory safety scan and the MEMORY token budget check, and ran `git diff --check`.
- Notes:
  - The wiki previously had no `index.md`, `log.md`, or `dreams/`.
  - Merge-commit state, session commands, and per-item history stay in the episode and the archived spec.
