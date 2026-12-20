# Pi ChatGPT subscription routes and hosted search

Checked 2026-12-20. This compares upstream capabilities, not a local account test. Recheck when Pi changes its OpenAI providers or OpenAI changes plan sharing.

## Two sign-ins, not interchangeable tokens

| Pi provider | Auth and transport | What the documentation establishes |
| --- | --- | --- |
| `openai-codex` | ChatGPT account OAuth, Codex plan limits. Pi's Codex adapter handles the account header and ChatGPT backend, normally trying WebSocket with HTTP streaming fallback. | [Codex authentication](https://developers.openai.com/codex/auth.md) and [hosted search](https://developers.openai.com/codex/web-search.md) describe Codex clients. Cached search and live access are different. A completed search is not proof of a live page fetch. |
| `openai` | Sign in with ChatGPT for eligible plan usage **or** API key for separately billed usage. Pi's Responses adapter uses the public API. | [Plan sharing](https://developers.openai.com/siwc/token-sharing-open-source.md) requires its own consent. [Inference](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference.md) specifies the public endpoint, not the ChatGPT backend. [Preview limits](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations.md) permit web search subject to model and account/workspace policy, require streaming without storage and exclude some ordinary request fields. |

Source check: repository `package.json` at `7237f090` pins Pi 1.4.0; the local Pi installation inspected was 1.10.0. Compared both distributions under `@earendil-works/`: `pi-ai/dist/providers/{openai,openai-codex}.js`, their `data/*.json` catalogs, `pi-ai/dist/api/openai-{responses,codex-responses,responses-shared}.js`, and `pi-coding-agent/dist/core/{model-registry,model-runtime}.js`. See [Pi subscriptions](https://github.com/earendil-works/pi/blob/v1.10.0/packages/coding-agent/docs/subscriptions.md) and [Pi AI callbacks](https://github.com/earendil-works/pi/blob/v1.4.0/packages/ai/README.md).

- The registry exposes `isUsingOAuth(model)` against a snapshot, provider subscription metadata, and `getProviderAuthStatus(provider)` including runtime overrides. A configured credential alone does not distinguish an API key from OAuth. Neither login metadata nor model registration proves entitlement. `streamSimple` resolves credentials at request time without the extension handling tokens.
- Both adapters expose `onPayload` and `onProviderStreamEvent`. Neither inspected version has a dedicated typed hosted search switch or assembles cited search results into the ordinary final assistant text. Raw terminal event status matters: a stream can start successfully and then fail.
- Pi 1.10.0's static catalogs have 42 `openai` and 11 `openai-codex` chat entries. Both inspected versions list 272,000 versus 500,000 context for `gpt-6.1-sol`, respectively. These are client settings, not measured provider limits or evidence of better search quality.

## Search calls, citations and prior art

The [Responses search guide](https://developers.openai.com/api/docs/guides/tools-web-search.md) distinguishes a hosted `web_search_call` (search, open or find) from a message's `url_citation` annotations (URL, title and text location). Optional `web_search_call.action.sources` lists consulted URLs, not necessarily citations. A model can skip an offered tool. An answer with Markdown links alone proves neither execution nor attribution. Responses guidance calls for prominent, clickable inline citations when displaying a sourced answer. This public schema does not guarantee identical events through the Codex subscription backend.

- [Codex's protocol](https://github.com/openai/codex/blob/main/codex-rs/protocol/src/models.rs) models search calls. A [Pi user](https://github.com/earendil-works/pi/issues/8556) reported observing Codex search progress and completion events, not a citation contract. The issue is a feature request, not a shipped switch.
- [pi-web-search](https://github.com/ttttmr/pi-web-search) documents a dedicated search model and Codex Responses support. [pi-codex-search](https://github.com/Leechael/pi-codex-search) reports conditional citations, handles access tokens and account IDs itself, and describes challenges with standalone search. Neither README proves Pi's registry returns citations for every account. OpenAI describes standalone search as under development and disabled by default.

## Reported operational differences

Pi users have reported [workspace permission differences](https://github.com/earendil-works/pi/issues/10953), [a quota reset mismatch with a subsequent fix reported](https://github.com/earendil-works/pi/issues/10480), and [unavailable picker entries](https://github.com/earendil-works/pi/issues/12466) including a [1.10.0 report](https://github.com/earendil-works/pi/issues/13410). See also [context budget differences](https://github.com/earendil-works/pi/issues/11021). These are account- and version-specific observations, not evidence of independent quotas or a general speed, reliability or quality ranking.
