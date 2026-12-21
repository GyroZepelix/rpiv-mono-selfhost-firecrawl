# Upstream sync for this fork

Load this page when merging an upstream `juicesharp/rpiv-mono` release into this fork (`GyroZepelix/rpiv-mono-selfhost-firecrawl`).

## Fork customizations to preserve

These are the user's standing "preserve all" customizations. Every sync so far (v2.9.0, v2.15.0) had to re-apply them by hand.

- **Root `package.json`**: keep `pi.extensions` listing exactly `./packages/rpiv-web-tools/index.ts` and `./packages/rpiv-ask-user-question/index.ts`. Keep the guarded `prepare` script, `command -v husky >/dev/null 2>&1 && husky || true`. Take every other upstream root change (scripts, versions, overrides).
- **Firecrawl endpoint and auth**:
  - The endpoint resolves as `FIRECRAWL_API_URL`, then `baseUrls.firecrawl`, then `https://api.firecrawl.dev/v2`. Firecrawl Cloud retires v1 on 2026-12-10 (HTTP 410 afterward), and current self-hosted images already return 404 for `/v1` routes. Keep the `/v2` default until upstream ships its own v2 migration (upstream 2.16.0 still hardcodes `/v1`).
  - Search parsing in `providers/firecrawl.ts` (`extractFirecrawlResults`) reads v2 `data.web` and falls back to a v1 `data[]` array; any other shape yields no results. The search-shape tests in the firecrawl configurable-URL block of `packages/rpiv-web-tools/index.test.ts` pin it (spec item `261209-1620-migrate-firecrawl-provider-to-v2-api`).
  - The Cloud hostname requires an API key. A self-hosted host may omit `Authorization`.
  - `providers/index.ts` must keep exporting `configureFirecrawl`, `FIRECRAWL_API_URL_ENV_VAR`, and `FIRECRAWL_DEFAULT_URL`.
- **Provider visibility is a conflict hotspot**: upstream's shared `isProviderConfigured` counts only an explicit URL for providers that have a `baseUrlEnvVar`. The fork also counts a resolved key for Firecrawl only, so that key-only Firecrawl Cloud stays visible. SearXNG and Ollama declare optional key env vars but stay URL-only. The rule is documented in `.rpiv/guidance/packages/rpiv-web-tools/architecture.md` and pinned by tests in the #204 block of `packages/rpiv-web-tools/index.test.ts`.
- **Visible-context guard** in `rpiv-ask-user-question`: this is a fork-only workaround for Claude 5.x explanations that are emitted as thinking. Keep all of these:
  - `tool/visible-context-guard.ts` and its test;
  - `ask-user-question.visible-context.test.ts`;
  - the `refuseWithoutVisibleContext` call in `execute` after validation;
  - the `missing_visible_context` error code in `tool/types.ts` (the schema has no fork parameter);
  - `visibleContextGuard` and `resolveVisibleContextGuard` in `config.ts` (guard off by default);
  - the `files` entry in `package.json`;
  - the doc rows in `README.md`, `docs/configuration.md`, and `docs/tool-schema.md`.

  Drop it only when [the issue page](../issues/agent-explanation-only-in-thinking-before-ask-user-question.md) says to revert.
- **Anthropic web search provider** (`rpiv-web-tools`, spec item `261120-2305-anthropic-web-search-provider-for-rpiv-web-tools`): fork-only because its subscription billing depends on the separate `@gotgenes/pi-anthropic-auth` extension. Keep all of these:
  - `providers/anthropic.ts` and `providers/anthropic.test.ts`, the `ANTHROPIC_PROVIDER_META` entry in `PROVIDERS` and its exports in `providers/index.ts`, and the `anthropic` case plus the `ProviderSettings` argument in `providers/factory.ts`;
  - `SearchResponse.answer`, `SearchContext`, and the optional `context` argument of `SearchProvider.search` in `providers/types.ts`;
  - the `fallbackProvider`, `fetchProvider`, and `anthropic` keys in `providers/config.ts`;
  - in `web-tools.ts`: `searchWithFallback`, `instantiateFetchProvider`, the `ctx.modelRegistry` pass-through in `web_search`'s `execute`, the `**Answer:**` rendering and `details.answer`/`details.fallbackFrom`, the `usesPiLogin` fallback rule in `getVisibleProviderNames`, and the three `--show` lines;
  - `web-tools.anthropic.test.ts`, the `Anthropic` label in the picker-order test and the `ANTHROPIC_API_KEY` reset in `index.test.ts`, and the fork-keys test in `providers/config.test.ts`;
  - the fork sections in the package `README.md`, `docs/providers.md`, `docs/configuration.md`, `docs/tools.md`, and the "Anthropic Provider (fork)" section of `.rpiv/guidance/packages/rpiv-web-tools/architecture.md`.
- **ChatGPT (Codex) search** (`rpiv-web-tools`, spec item `261220-1909-chatgpt-primary-web-search-via-pi-openai-codex`): keep `providers/openai-codex.ts`, its metadata/export in `providers/index.ts`, the keyless factory case and optional search `envVar`. Preserve Pi's built-in stored subscription OAuth route only: no API key or alternate endpoint. Recheck the effective route and pre-dispatch header guards when upgrading Pi. Unrelated `models.json` entries can rebuild the catalog without changing the route. Accept results only from completed hosted search and annotated final output items on the same successful response; terminal output can be empty.
  - Keep `ProviderMeta.usesPiLogin` for both Anthropic and Codex, the keyless picker and `--show` handling, and cancellation without fallback (including a Pi abort without a caller signal). Retain `web-tools.openai-codex.test.ts`, visibility and picker-order tests, package docs and architecture guidance. The three-field Codex/Firecrawl routing example is local configuration, **not** a package default.
- **Optional voice native modules** (spec item `261122-1316-make-fork-installable-on-termux-android`): `packages/rpiv-voice/package.json` keeps `decibri` and `sherpa-onnx-node` in `optionalDependencies`, not `dependencies`, so that the fork installs on Termux. npm reports Termux as `os: android`, and `decibri` declares `os: [win32, darwin, linux]`, so a hard dependency aborts the root install with `EBADPLATFORM`. The `package-lock.json` entries `node_modules/decibri` and `node_modules/sherpa-onnx-node` must keep `"optional": true`. Both modules are lazy-loaded, and rpiv-voice is not in the root `pi.extensions`. Drop this only when upstream makes both modules optional or drops them.
- **Configurable question cap** in `rpiv-ask-user-question`: keep `maxQuestions` (integer 1 to 15, default and invalid fallback 4). Preserve the single registration-time value for the schema, validator and built-in guidance, including the plain-text fallback for longer rounds. Check `ask-user-question.guidance.test.ts` and the explicit 15-question override in `factory.test.ts`. The separate `rpiv-pi` skills' batching examples do not define the extension's limit.

## Merge procedure

- **Preview conflicts read-only first**: run `git merge-tree --write-tree main <tag>`. Then merge the release tag with `git merge --no-ff --no-commit <tag>` on a `sync/upstream-<tag>` branch.
- **Resolve as upstream baseline plus fork delta**: start from the upstream file and layer the fork behavior onto it. Do not restore obsolete fork prose for features upstream changed.
- **Relative imports use `.ts` specifiers since v2.15.0**: `npm run check:ts-specifiers` enforces this. Most conflicts in fork-touched files come from this switch.
- **Stage resolved paths explicitly**: keep `spec/` and `wiki/` out of the resolution staging. The only dependency action is a lockfile-exact `npm ci`, followed by `git diff --quiet -- package-lock.json`.

## Verification

- **Fork-retention check**: the file set from `git diff --name-only <merge-base> <fork-head>` should equal the file set still differing from the upstream tag, `git diff --name-only <tag>`. Exclude `spec/` and `wiki/` from both. Then confirm each fork-added line still exists, normalising `.js` to `.ts`. This catches customizations that were silently lost.
- **Check order**:
  1. `check:ts-specifiers`, `check:host-provided-deps`, `check:file-sizes`, and `check:decision-codes`. The last one rejects parenthesized decision codes such as `(D03)` in any `.ts` file, including test comments.
  2. `npm test` and `npm run test:outside-coverage`.
  3. `npx biome check --error-on-warnings .` (without `--write`), `npx tsc --noEmit -p tsconfig.base.json`, and `npm run build:site`.
  4. `npm run check` last, because it writes and mirrors `.husky/pre-commit`.
- **Pi smoke without a model call**:
  - Run `pi --no-extensions -e . --no-session` inside tmux. Piping it through `tee` breaks the TUI.
  - Pi has no tool-listing command, and `/export` fails for in-memory sessions. To prove `ask_user_question`, `web_search`, and `web_fetch` are registered, also load a throwaway probe extension from `/tmp` that writes `pi.getAllTools()` names on `session_start`.
- **`/web-tools --show` isolation**: an empty temporary `XDG_CONFIG_HOME` still falls back to the real `~/.config` web-tools config. Keys are masked and the read is read-only. Use a non-empty temporary config when you need full isolation.
