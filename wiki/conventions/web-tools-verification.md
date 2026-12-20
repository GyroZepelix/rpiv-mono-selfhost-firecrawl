# Web tools verification

Use this page to distinguish provider evidence from installed Pi routing when testing this fork.

## Provider and installation checks

- **Check which `rpiv-web-tools` Pi loads before activation.** Resolve enabled extensions offline and verify the loaded registry and factory include the change. A Git install on `main` is separate from the working tree until push and `pi update`. With approval, probe a working-tree Firecrawl import in Node or use Pi’s registry for subscription search. Neither proves installed routing; check the actual backend and fallback in fresh Pi.

- **Run the registered search tool with Pi's normal model configuration.** A registry probe with `modelsPath: null` bypasses `models.json`. Even an override for a different Codex model can change object identity without changing the search route. The [registry regression tests](../../packages/rpiv-web-tools/web-tools.openai-codex.test.ts) exercise this with Pi's real model loader and a stub transport.

- **Validate Codex citations before redacting the probe output.** Parse the final message’s `url_citation` URL and record HTTP(S) validity and any expected public host match separately. Redact the path and query for display. A path allowlist can hide a valid URL, leaving only a string type and forcing another approved search.

Evidence: [Firecrawl v2 verification](../../spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/verification.md) and [Codex probe and installation checks](../../spec/archive/261220-1909-chatgpt-primary-web-search-via-pi-openai-codex/verification.md).
