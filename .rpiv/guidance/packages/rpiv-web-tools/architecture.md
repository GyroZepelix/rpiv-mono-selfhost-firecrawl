# rpiv-web-tools

## Monorepo Context
Sibling Pi extension in `rpiv-mono`. Lockstep version with the rest of the `@juicesharp/rpiv-*` family — never bump independently. Listed in `siblings.ts`; peer-pinned by `rpiv-pi` as `"*"`. Provides `web_search`/`web_fetch` consumed by the web-search-class agent in `rpiv-pi/agents/`.

## Responsibility
Pi extension exposing two tools (`web_search`, `web_fetch`) and one `/web-tools` slash command for configuration. Search is backed by a registry of configurable providers (selected per-call, by env, or via `config.provider` — see below) — hosted REST vendors (Brave, Tavily, Serper, Exa, You.com, Jina, Perplexity) plus endpoint-configurable Firecrawl, SearXNG, and Ollama, and the fork-only Anthropic and ChatGPT providers. Fetch dispatches three ways (URL interceptors → fetch provider's native fetch → generic HTML-to-text fallback), with truncation-and-temp-file-spill for context-safe payload sizes.

## Dependencies
- **`@earendil-works/pi-coding-agent`** (peer): `ExtensionAPI`, truncation helpers, default size limits
- **`@earendil-works/pi-tui`** (peer): rendering primitives
- **`typebox`** (`peerDependencies: "*"`, host-provided): tool parameter + config schemas. Pi supplies and aliases `typebox` at load time, so it is never a `dependencies` entry (v2.12.0, #282)
- **`@juicesharp/rpiv-config`**: `configPath`, `loadJsonConfigWithLegacyFallback`, `saveJsonConfig`, `validateGuidanceFields`, `GuidanceFieldsSchema`
- **Ten configurable search providers** (hosted REST vendors + endpoint-configurable Firecrawl/SearXNG/Ollama): key resolved env-first, config-second where required
- Node built-ins for config persistence + temp-file spill

## Consumers
- **Pi extension host**: loads via `pi.extensions: ["./index.ts"]`
- **`rpiv-pi`**: lists in `peerDependencies` and `siblings.ts`; the web-search-class agent declares `web_search, web_fetch` in its tool allowlist

## Module Structure
```
.
├── index.ts                  — Pi extension entry + barrel re-exports
├── web-tools.ts              — Composer: config persistence, key/base-URL resolution, three-way fetch dispatch, tool + command registration
└── providers/                — Provider registry; each vendor owns its client end-to-end
    ├── types.ts              — Stable provider contracts (see below)
    ├── config.ts             — WebToolsConfig schema/IO (provider, apiKeys, baseUrls, guidance, interceptors)
    ├── factory.ts            — createSearchProvider(name, creds) → SearchProvider | FullProvider
    ├── fetch-helpers.ts      — Shared HTTP/fetch utilities for provider clients
    ├── index.ts              — Barrel: re-exports types, providers, factory, and `PROVIDERS` metadata array
    ├── <vendor>.ts ×10       — brave, tavily, serper, exa, youcom, jina, firecrawl, perplexity, searxng, ollama
    ├── anthropic.ts          — Fork: Anthropic server-side web search (Pi login via modelRegistry, else API key)
    ├── openai-codex.ts       — Fork: cited ChatGPT search via Pi subscription only
    └── interceptors/         — URL interceptors (host specialists, e.g. GitHub clone-and-read) + chain
```

Stable types (`providers/types.ts`):
```ts
interface SearchResult { title: string; url: string; snippet: string; }
interface SearchResponse { query: string; results: SearchResult[]; answer?: string; }  // answer: Anthropic only
interface SearchContext { modelRegistry?: ExtensionContext["modelRegistry"]; }        // Pi context for search()
interface FetchResponse { text: string; title?: string; contentType?: string; contentLength?: number; }
interface SearchProvider { readonly name; readonly label; readonly envVar?;
  search(query: string, maxResults: number, signal?: AbortSignal, context?: SearchContext): Promise<SearchResponse>; }
interface FetchProvider { /* …same readonly fields… */
  fetch(url: string, raw: boolean, signal?: AbortSignal): Promise<FetchResponse>; }
type FullProvider = SearchProvider & FetchProvider;   // role-split: search-only vs full
type ProviderRole = "search" | "fetch";
interface ProviderMeta { name; label; usesPiLogin?; envVar?; fallbackEnvVar?; baseUrlEnvVar?; defaultBaseUrl?;
  roles: ReadonlyArray<ProviderRole>; configure?(ui, current): Promise<ProviderConfigChange | null>; }
// configure() UI contract: ProviderConfigUi, ProviderConfigCurrent, ProviderConfigChange
```

`web-tools.ts` is metadata-driven: it reads the `PROVIDERS` `ProviderMeta[]` for resolution and UI listing and never depends on a specific vendor's wire shape. Search-only providers (Brave, Serper, SearXNG, Perplexity, Anthropic, ChatGPT) implement `SearchProvider`; full providers (Tavily, Exa, You.com, Jina, Firecrawl, Ollama) also implement `fetch()`.

## Active-Provider Selection (four-tier chain, first wins)
`instantiateProvider(config, override?)` (web-tools.ts:175-198) is the single instantiation path shared by both tools: **per-call `provider` tool parameter → `WEB_SEARCH_PROVIDER` env var → `config.provider` → default (brave)**. `web_search`'s optional `provider` param (web-tools.ts:331-341) is a TypeBox union of the CONFIGURED provider names (`getVisibleProviderNames`: `isProviderConfigured` — a resolved key, or an explicit env/config base URL for URL-configurable providers; Firecrawl alone also counts a resolved key with the default Cloud URL, while SearXNG/Ollama stay URL-only and a bare default URL never counts — plus the active provider and a `usesPiLogin` fallback; `brave` when nothing is) and targets a different backend for a single call without mutating saved config; unknown names throw the uniform `Unknown web_search provider` error, and a named provider still needs its own credentials — never a silent fallback. Advertising every backend let models fill the optional param with an unconfigured provider (`brave`) and override the user's choice (#204). The enum is built at registration, so a successful `/web-tools` save calls `refreshWebSearchSchema` (re-registers `web_search`; Pi replaces a re-registered tool's definition). `isProviderConfigured` is shared with the `/web-tools` picker's `(configured)` marker. `WEB_SEARCH_PROVIDER` lets an operator pin the backend without editing config; it is validated **lazily**: `resolveActiveProviderName` does not validate, so a bogus value renders honestly in `/web-tools --show`/picker and only throws when env is actually the resolving tier for a call (an override wins without consulting it).

## API Key Resolution (env wins over config, per provider)
For providers with an `envVar`, key resolution is a **per-provider env-then-config chain**: the provider's own environment variable takes priority (each provider's META owns its `envVar`, plus an optional `fallbackEnvVar` read when it is unset — You.com's `YDC_API_KEY`), and the persisted config's `apiKeys[<provider>]` field fills in if env is absent. Providers that require credentials surface missing credentials as a thrown `Error` at tool entry — never as a degraded fallback; self-hosted Firecrawl and SearXNG, plus local Ollama, may run without a key. A top-level legacy `config.apiKey` is honored as a fallback **for Brave only** (`LEGACY_TOP_LEVEL_KEY_PROVIDER`), regardless of the active provider; `/web-tools` deletes it from the saved shape on first save (lazy migration). Config is read via `loadJsonConfigWithLegacyFallback` (`readConfig`, providers/config.ts:147): `XDG_CONFIG_HOME` is honored when set, with a one-way fallback to the legacy `~/.config` path only when no file exists at the new location; a JSON parse failure returns an empty config, while a schema violation degrades **per-field** (`salvageConfig` drops only the offending paths — `{}` is the floor, never the default response to a partially-bad file). The persisted config file is written with `0o600` permissions.

## Base-URL Resolution (configurable endpoints)
`resolveProviderBaseUrl(meta, config)`: providers that declare `baseUrlEnvVar` (Firecrawl, SearXNG, Ollama) resolve their endpoint **env → `config.baseUrls[<provider>]` → `meta.defaultBaseUrl` → `""`**. Other hosted providers (no `baseUrlEnvVar`) short-circuit to `""`. Firecrawl defaults to Cloud and requires a key for the `api.firecrawl.dev` Cloud hostname (after URL normalization); an endpoint on a different self-hosted hostname may omit the key and therefore the `Authorization` header. The `configure()` META hook lets endpoint-configurable providers drive a richer `/web-tools` prompt instead of the default single-key input.

## Anthropic Provider (fork)
Fork-only, on the upstream-sync keep-list. `providers/anthropic.ts` runs Anthropic's server-side `web_search_20250305` tool. Transport order: **(1)** Pi's `anthropic` login through `SearchContext.modelRegistry.streamSimple()` — `onPayload` replaces the request's tools with exactly the search tool (and drops `tool_choice`), and `onProviderStreamEvent` captures the `web_search_tool_result` and citation blocks that Pi's message assembly drops; this is the only path where `@gotgenes/pi-anthropic-auth` bills a Claude subscription; **(2)** `ANTHROPIC_API_KEY`/`apiKeys.anthropic` as a plain `x-api-key` request. **Never send an `sk-ant-oat` OAuth token by direct `fetch()`** — it is rejected before any request (third-party "extra usage" risk). Model: fixed preference `claude-haiku-5-5` → `claude-sonnet-5-5`, `config.anthropic.model` overrides; `config.anthropic.maxUses` defaults to 3, bounded 1..10; reasoning is left unset (no `@earendil-works/pi-ai` import). Registry types derive from `pi-coding-agent`'s `ExtensionContext["modelRegistry"]`. The tool's `execute` passes `{ modelRegistry: ctx.modelRegistry }` to every provider's `search()`; only Anthropic and ChatGPT use it. Tool errors (inside HTTP 200), HTTP errors, missing credentials, and refusals without sources throw; an answer without sources is a result.

**Search fallback** (`searchWithFallback`): when no per-call `provider` was given and the resolved default throws, `config.fallbackProvider` (known, different from the default) runs once; the result carries a `Note:` line and `details.fallbackFrom`. No fallback on zero results, abort, or per-call override (a named provider is still never silently replaced); both failing throws one error with both messages. **Enum:** `anthropic` is listed when active, the configured fallback, or keyed (Pi login is not probed at registration).

## ChatGPT Provider (fork)
`providers/openai-codex.ts` is search-only. It requires the registry's available built-in `gpt-6.1-sol` on `openai-codex-responses` at the ChatGPT backend, configured stored OAuth, and subscription metadata. Reject runtime, extension and route overrides. Match the available and requested models by effective route, not object identity: Pi can rebuild the entire catalog for an unrelated `models.json` edit. Require `transformHeaders` to see no configured headers before dispatch, since Pi can merge them after lookup. Never resolve a key or copy headers. `streamSimple` owns auth and refresh. Recheck the route in `onPayload` before installing only `web_search` on the isolated SSE request.

Per-request capture requires a completed search action and a completed final assistant message's `url_citation` annotations in `response.output_item.done`, matching created/completed response, and successful Pi result. Terminal output can be empty. Neither prose nor progress nor consulted sources count. Omit answer and snippets; missing proof throws a safe error. `usesPiLogin` enables fallback visibility without checking login. With no `envVar`, ChatGPT skips key lookup, display and prompts. Local routing uses `provider: openai-codex`, `fallbackProvider: firecrawl`, `fetchProvider: firecrawl`; this is not a new package default.

## Three-Way web_fetch Dispatch
`web_fetch` resolves a body in priority order (web-tools.ts `registerWebFetchTool`): **(1)** URL interceptors (`providers/interceptors/`, currently GitHub; cheap-reject `null` for unrelated hosts; enabled either by end-user `config.interceptors.github` boolean-or-options OR by an embedding consumer via `registerWebTools(pi, { interceptors: { github: true } })` — default OFF, end-user config wins, an explicit `false` overrides a consumer default) → **(2)** the fetch provider's native `fetch()` when `"fetch" in provider` (full providers) — `config.fetchProvider` when set (fork; validated like a per-call name, unknown throws), else the active provider from the four-tier chain → **(3)** generic HTML-to-text fallback. The factory returns `SearchProvider | FullProvider`; consumers narrow on `"fetch" in provider`.

## Outbound API Call Shape
See providers/brave.ts:31-55 for the canonical client shape (`URL`+`searchParams.set`, `AbortSignal` forwarding, `!res.ok` throw, boundary normalization; SSRF guard `parseAndAssertHttpUrl` rejects non-http(s) protocols and loopback/RFC1918/link-local hosts); the rules are enumerated under Architectural Boundaries below.

## Truncate-Then-Spill Pattern (for large payloads)
See web-tools.ts:464-483 for the spill sequence (`truncateHead` → `spillFullContentToTempFile` → `details.fullOutputPath` + truncation footer). The architectural rule: **never return more than the truncation budget inline**, even if the caller has room.

## Architectural Boundaries
- **NO retry/backoff/throttle** — vendor 429s surface as a thrown error to the agent
- **NO hand-concatenated query strings** — always `new URL(...)` + `searchParams.set`
- **Vendor JSON normalized at the boundary** — internal result shape isolates the rest of the file from vendor-API changes
- **Hard failures throw `Error`** — the host turns it into a tool-error message; never return success-shaped envelopes for failures
- **SSRF guard on every fetched URL** — `parseAndAssertHttpUrl` + private/loopback hostname rejection before any request
- **Config file mode 0o600** — secrets at rest; config loader returns `{}` on parse failure (never crashes)
- **`web_fetch` text-only** — `image/`, `video/`, `audio/` content types throw `Unsupported content type`

<important if="you are adding a new web tool to this extension">
## Adding a Tool
1. **Auth source**: reuse the existing credential resolver when adding another endpoint under the same vendor; otherwise add a parallel resolver with its own env-var + config-field
2. **API client**: own banner section per client; URL via `URL`+`searchParams`, forward the caller's `AbortSignal`, throw on `!res.ok`
3. **Boundary normalization**: every client returns an internal shape — vendor JSON never leaks
4. **Tool registration**: snake_case name, TypeBox params, dual-channel envelope (`content` + typed `details`)
5. **Spill discipline**: large output is truncated inline and spilled to a temp file recorded in `details.fullOutputPath`
6. **Render**: theme-token styling only — no raw ANSI
</important>
