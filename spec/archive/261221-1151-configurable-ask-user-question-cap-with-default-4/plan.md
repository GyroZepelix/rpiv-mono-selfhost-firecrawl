# Plan: Configurable ask_user_question cap with default 4

Work item: `261221-1151-configurable-ask-user-question-cap-with-default-4`
Status: Planned
Created: 2026-12-21
Updated: 2026-12-21
Assurance: low - one extension, reversible config default, existing schema and tool registration tests.

## Goal

Keep long question rounds out of the popup by default so the user can answer them in prose.

## Context

B2 from [Library of Alexandria](handoff.md). Handoff intake: Context table below. `handoff.md` is unverified source material and does not override this plan.

| Line | Kind | Check | User verdict |
| --- | --- | --- | --- |

No dropped, changed or contradicted lines. At `efc0626b`, `packages/rpiv-ask-user-question/tool/types.ts`, `tool/validate-questionnaire.ts` and `ask-user-question.ts` use a fixed 15. The extension's `config.ts` already uses the shared read-only loader with XDG and legacy fallback.

## Requirements

- R1: Read the per-call cap from the existing extension config. Default to 4.
- R2: Use the effective cap in the questions array's maxItems and description, runtime validation and error text, built-in snippet and guidelines.

## Decision Log

- D1 (S1): Accept integer `maxQuestions` values from 1 through 15. Missing or invalid values fall back to 4. This preserves the former maximum as an opt-in.
- D2 (S2): For longer rounds, tell the model to ask the whole round in plain text rather than stacking calls.
- D3: Resolve once per tool registration alongside guidance. Reload to apply changes, keeping schema and execution consistent. Preserve explicit guidance overrides verbatim.

## Out of scope

No new tool arguments, UI or option-limit changes, rewriting custom prompts, modifying installed settings, or changing other skills.

## Work breakdown

- [x] T01: Add the config resolver. Build the schema and default guidance from the same registered value passed to the pure validator. Keep the existing error code and validation order.
- [x] T02: Cover the boundaries below with isolated config and registered tool tests. Retain the full 15-question flow with an explicit override. Update the package README, configuration and tool-schema docs and the extension's site tagline.

## Acceptance criteria

- Absent config accepts 4 and rejects 5; `{"maxQuestions":6}` accepts 6 and rejects 7. Both schema and runtime enforce these bounds. Direct execution above the limit returns `too_many_questions` and names the effective cap before opening a dialog.
- 1 and 15 are valid. Zero, negative, fractional, above-range and nonnumeric values fall back to 4.
- Built-in prompt text and schema descriptions match the registered cap. Longer rounds are directed to prose. Overrides still replace only their corresponding fields.

## Verification plan

Run from the root, starting with the changed test files, then:

- `npm test -- packages/rpiv-ask-user-question`
- `node_modules/.bin/biome check --error-on-warnings packages/rpiv-ask-user-question`
- `node_modules/.bin/tsc --noEmit -p tsconfig.base.json`
- `git diff --check` and inspect the updated usage examples against D1-D3.

## Execution handoff

Read this plan, `item.yaml` and applicable instructions completely. Make the smallest change within this scope at the recorded assurance level. Record verified results, failures, skipped checks and uncertainty. Stop for material changes, dependencies, migrations, destructive actions, external writes, commits or pushes.
