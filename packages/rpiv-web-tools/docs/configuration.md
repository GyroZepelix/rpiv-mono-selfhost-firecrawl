# Configuration reference

Where the config file lives, every key it accepts, how malformed values are
handled, and the full `/web-tools` command surface.

## File location

```
~/.config/rpiv-web-tools/config.json
```

The directory root is XDG-aware: when `XDG_CONFIG_HOME` is set to an absolute
path (or a `~`-prefixed one), the file is
`$XDG_CONFIG_HOME/rpiv-web-tools/config.json` instead. An unset, empty,
whitespace-only, or relative `XDG_CONFIG_HOME` is ignored and `~/.config` is
used.

**Legacy fallback is read-only and one-way.** If no file exists at the
XDG-resolved path, the always-`~/.config` location is read instead, so a config
written before you set `XDG_CONFIG_HOME` is still found. Writes always go to the
XDG-resolved path — nothing is copied back. A *malformed* file at the XDG path
does not fall back; it warns and yields an empty config.

The file is written with mode `0o600` (user read/write only). The chmod is
best-effort: some filesystems ignore it, and it never gates whether the save
succeeded. When the write itself fails, `/web-tools` says so explicitly rather
than claiming a save:

```
Failed to save Exa API key to ~/.config/rpiv-web-tools/config.json — disk write failed
```

## Keys

| Key | Type | Default | What it does |
| --- | --- | --- | --- |
| `provider` | string | `"brave"` when absent | Active search backend. Tier 3 of 4 — see [providers.md](providers.md#active-provider) |
| `fallbackProvider` | string | unset | Fork: search backend tried once when the default search provider throws — see [providers.md](providers.md#search-fallback) |
| `fetchProvider` | string | unset (active provider) | Fork: backend whose native fetch serves `web_fetch` — see [providers.md](providers.md#fetch-provider) |
| `anthropic.model` | string | `claude-haiku-5-5`, then `claude-sonnet-5-5` | Fork: Anthropic search model override — see [providers.md](providers.md#anthropic-fork-addition) |
| `anthropic.maxUses` | number | `3` | Fork: Anthropic searches per call, bounded 1 to 10 |
| `apiKeys` | `Record<string, string>` | `{}` | Per-provider key map, keyed by provider name |
| `baseUrls` | `Record<string, string>` | `{}` | Base URL per provider; only consulted for `firecrawl`, `searxng`, and `ollama` |
| `apiKey` | string | unset | Legacy top-level Brave key. Migrated into `apiKeys.brave` and deleted on the next `/web-tools` save |
| `guidance.web_search.promptSnippet` | string | `"Search the web for up-to-date information"` | One-line description the model sees for `web_search` |
| `guidance.web_search.promptGuidelines` | string[] | 5 built-in lines | Usage rules the model sees for `web_search` |
| `guidance.web_fetch.promptSnippet` | string | `"Fetch and read content from a specific URL"` | One-line description the model sees for `web_fetch` |
| `guidance.web_fetch.promptGuidelines` | string[] | 4 built-in lines | Usage rules the model sees for `web_fetch` |
| `interceptors.github` | `boolean \| object` | absent → disabled | GitHub URL interceptor opt-in — see [github-interceptor.md](github-interceptor.md) |

Every key is optional, and unknown keys round-trip untouched — the file is never
rewritten to drop fields it does not recognise.

## Failure behaviour

The whole file degrades to an empty config rather than crashing the session when
it is missing, is not valid JSON, or is a directory. A schema violation degrades
per field: only the offending paths are dropped for the session (an empty config
remains the floor when nothing salvageable is left).

Guidance validation is independently fail-soft: an empty string, a wrong type,
or an empty array in any `promptSnippet` / `promptGuidelines` / `description`
field silently falls back to the built-in default for that field alone. The
other fields are unaffected.

## Executor guidance overrides

`promptSnippet` and `promptGuidelines` control what the model is told about each
tool. Note the per-tool nesting under `guidance.web_search` and
`guidance.web_fetch` — this differs from the flat `guidance` shape used by
single-tool siblings such as `rpiv-advisor` and `rpiv-todo`.

```json
{
  "provider": "exa",
  "apiKeys": {
    "exa": "sk-...",
    "brave": "sk-..."
  },
  "interceptors": {
    "github": true
  },
  "guidance": {
    "web_search": {
      "promptSnippet": "Search the web for current docs and library versions",
      "promptGuidelines": [
        "Only call web_search when training-data answers may be stale.",
        "Always include a Sources: section with markdown hyperlinks."
      ]
    },
    "web_fetch": {
      "promptSnippet": "Fetch a specific URL and read its content"
    }
  }
}
```

Each field is independent: omit one and its built-in default is kept.

**Guidance is read once, at registration time**, so guidance edits take effect
on the next Pi session start. Provider and key config, by contrast, is re-read
on every tool call — switching provider or key needs no restart.

## ChatGPT search with Firecrawl

In this fork, run `/login openai-codex` in Pi. Merge these three fields into
the effective file, keeping existing keys, Firecrawl endpoint and other settings:

```json
{
  "provider": "openai-codex",
  "fallbackProvider": "firecrawl",
  "fetchProvider": "firecrawl"
}
```

Brave remains the package default. Check `WEB_SEARCH_PROVIDER` first: it wins
over `provider`. Make sure Firecrawl is already configured for your instance or
Cloud. When default search fails the query can also go to Firecrawl; ordinary
non-intercepted `web_fetch` calls use Firecrawl directly. Restart Pi to refresh
the schema after editing the file. See [Codex requirements](providers.md#chatgpt-codex-fork).

## `/web-tools`

Description: *Choose a web_search provider (Pi login, API key or URL)*.

Running it with no arguments opens a provider picker (active provider first with
`✓`, already-configured providers suffixed `(configured)`), then prompts for
that provider's API key. Pressing Enter on an empty input keeps the existing key
while still persisting the provider switch. Firecrawl, SearXNG, and Ollama
drive their own flow instead: base URL first, then the optional key. Anthropic
(fork) asks for one optional key; Enter keeps an existing key or leaves it
unset so searches use Pi's Anthropic login. ChatGPT (Codex) selects the provider
without a key prompt or login check, preserving legacy keys. `fallbackProvider`,
`fetchProvider`, and `anthropic.*` have no prompts; edit the file.

The command requires an interactive session; without one it reports
`/web-tools requires interactive mode` and does nothing.

### `--show`

The only flag. It prints the resolved configuration without changing anything:

- the config file path in use
- the active provider and which tier it came from (`env`, `config`, `default`)
- `fallback provider`, `fetch provider` (`(not set) (uses active provider)` when
  unset), and `anthropic model` (the configured model, or the default
  preference list) — fork lines
- `openai-codex`: Pi login required, not checked; no key accepted
- one line per key-capable provider: the resolved key masked as first four characters,
  `...`, last four characters — with the env-var and config-file values shown
  separately so you can see which one won. Unset values render `(not set)`
- one `<provider> url: <resolved> (source: …)` line for each provider that
  declares a base URL (Firecrawl, SearXNG, and Ollama)
- a `URL interceptors:` block reporting the GitHub interceptor's state

Any other argument is ignored and falls through to the interactive picker.

## Environment variables

| Variable | Effect |
| --- | --- |
| `XDG_CONFIG_HOME` | Config directory root; must be absolute or `~`-prefixed, else ignored |
| `WEB_SEARCH_PROVIDER` | Pins the active provider above the config file |
| `BRAVE_SEARCH_API_KEY`, `TAVILY_API_KEY`, `SERPER_API_KEY`, `EXA_API_KEY`, `YOUCOM_API_KEY` (or `YDC_API_KEY`), `JINA_API_KEY`, `FIRECRAWL_API_KEY`, `PERPLEXITY_API_KEY`, `SEARXNG_API_KEY`, `OLLAMA_API_KEY`, `ANTHROPIC_API_KEY` | Per-provider keys; win over `apiKeys.<provider>` |
| `FIRECRAWL_API_URL`, `SEARXNG_URL`, `OLLAMA_HOST` | Hosted or self-hosted base URLs; win over `baseUrls.<provider>` |
| `GITHUB_TOKEN` | Read only to display it masked in `/web-tools --show`; GitHub auth itself flows through `gh` |

All values are trimmed, so an empty or whitespace-only variable counts as unset.
