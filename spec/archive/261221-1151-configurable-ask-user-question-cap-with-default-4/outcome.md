# Outcome: Configurable ask_user_question cap with default 4

Work item: `261221-1151-configurable-ask-user-question-cap-with-default-4`
Disposition: completed
Date: 2026-12-21

## Delivered scope

B2 delivered R1 and R2 as planned. `maxQuestions` accepts integers 1 through 15, with 4 for missing or invalid values. The registered schema, runtime validator and built-in guidance share one limit. Longer rounds are directed to prose. Explicit guidance overrides remain verbatim.

## Verification summary

[Verification](verification.md) records 902 passing package tests, TypeScript, Biome, repository checks and the pre-change failures. Completion and archival approved by the user.

## Residual risks

Installed Pi was not changed or reloaded. Custom prompts and the separate rpiv-pi skills can still suggest larger batches; the registered limit remains enforced.

## Source references

Under `packages/rpiv-ask-user-question/`: `config.ts`, `tool/types.ts`, `tool/validate-questionnaire.ts`, `ask-user-question.ts`, registration and factory tests, and usage docs. The site tagline and tool architecture notes were aligned.

## Wiki updates

Updated `wiki/workflows/upstream-sync.md`, `wiki/issues/agent-explanation-only-in-thinking-before-ask-user-question.md` and `wiki/log.md` to distinguish the configurable cap from the fixed ceiling and the independent context guard.
