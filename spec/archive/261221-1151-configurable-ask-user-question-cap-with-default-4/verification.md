# Verification: Configurable ask_user_question cap with default 4

Work item: `261221-1151-configurable-ask-user-question-cap-with-default-4`
Date: 2026-12-21

## Environment

Local working tree based on `efc0626b`, Node v26.15.1, npm 11.21.3. Vitest uses a temporary HOME.

## Commands and checks

| Check | Result | Evidence |
| --- | --- | --- |
| `npm test -- packages/rpiv-ask-user-question/{ask-user-question.guidance,tool/types,factory,ask-user-question.execute}.test.ts` | Pass | 127 tests. Before the implementation, 18 failed, including acceptance of a fifth question and a prompt advertising 15. |
| `npm test -- packages/rpiv-ask-user-question` | Pass | 902 tests in 45 files |
| `node_modules/.bin/biome check --error-on-warnings packages/rpiv-ask-user-question` | Pass | 93 files after fixing three formatting findings |
| `node_modules/.bin/tsc --noEmit -p tsconfig.base.json` | Pass | No diagnostics |
| npm checks: file-sizes, decision-codes, ts-specifiers, host-provided-deps | Pass | All four exited successfully |
| `git diff --check` and documentation review | Pass | README, settings example, schema reference and site tagline distinguish the default from the configured limit. |

## Requirement coverage

| Requirement | Evidence | Status |
| --- | --- | --- |
| R1 | Registered tool tests exercise absent and invalid config, 1, 6 and 15. Factory tests retain the 15-question dialog with explicit config. | Pass |
| R2 | Registered schema, descriptions, prompts and direct execution agree at 4 and 6, even after the config changes on disk. Over-limit calls fail before UI; built-in guidance points to plain text. Custom overrides still win. | Pass |

## Review and limitations

The separate `packages/rpiv-pi/skills` batching instructions still mention 15. They were not changed under this extension-only plan. No live Pi reload, site build or full monorepo test suite was run. Installed settings were not changed.
