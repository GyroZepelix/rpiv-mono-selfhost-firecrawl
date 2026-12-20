# Dream learnings: 261220-1909-chatgpt-primary-web-search-via-pi-openai-codex

Work item: `261220-1909-chatgpt-primary-web-search-via-pi-openai-codex`

> Historical snapshot: this ledger records what Dream retained at each Gamemaster checkpoint. Current source, plans, verification, outcomes, and current dynamic destinations remain authoritative.

<!-- dream-checkpoints:start -->

## Gamemaster checkpoint: 261220-1909-chatgpt-primary-web-search-via-pi-openai-codex/direct

Date: 2026-12-20
Dream log: [2026-12-20-1942-gamemaster-checkpoint-261220-1909-chatgpt-primary-web-search-via-pi-openai-codex.md](../2026-12-20-1942-gamemaster-checkpoint-261220-1909-chatgpt-primary-web-search-via-pi-openai-codex.md)
Outcome: retained learning

### Local proof versus installed routing

- **Exact written text:**

```markdown
- **Check which `rpiv-web-tools` Pi loads before activation.** Resolve enabled extensions offline and verify the loaded registry and factory include the change. A Git install on `main` is separate from the working tree until push and `pi update`. With approval, probe a working-tree Firecrawl import in Node or use Pi’s registry for subscription search. Neither proves installed routing; check the actual backend and fallback in fresh Pi.
```

- **Destination and classification:** `wiki/conventions/web-tools-verification.md` - `Topic-specific dynamic knowledge` - `MOVE`
- **Closest existing guidance:** `wiki/observations.md:10` "Live-check an `rpiv-web-tools` provider change from the working tree before pushing" - Adds an offline installation check and distinguishes subscription probes from key-based tests.
- **Admission basis:** `recurrence`
- **Session evidence or selection reason:** Offline resolution found the old Git copy again after the earlier Firecrawl mismatch. Promoted and removed that observation.
- **Expected future benefit:** Avoid activating a provider the consuming Pi does not load.
- **Why this tier:** Two independent provider changes support a web-tools workflow, not a general release rule.

### Citation evidence before redaction

- **Exact written text:**

```markdown
- **Validate Codex citations before redacting the probe output.** Parse the final message’s `url_citation` URL and record HTTP(S) validity and any expected public host match separately. Redact the path and query for display. A path allowlist can hide a valid URL, leaving only a string type and forcing another approved search.
```

- **Destination and classification:** `wiki/conventions/web-tools-verification.md` - `Topic-specific dynamic knowledge` - `ADD`
- **Closest existing guidance:** `wiki/workflows/upstream-sync.md:33` "Accept results only from completed hosted search and annotated final output items on the same successful response" - Does not cover preserving URL validity during probe sanitization.
- **Admission basis:** `observed failure prevention`
- **Session evidence or selection reason:** The first approved probe lost URL proof; the separately approved corrected probe retained validity and host independently.
- **Expected future benefit:** Avoid another subscription request solely to recover evidence.
- **Why this tier:** Specific to Codex citation checks and demonstrated directly, not speculative.
