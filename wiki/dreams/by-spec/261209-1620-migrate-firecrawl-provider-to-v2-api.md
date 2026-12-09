# Dream learnings: 261209-1620-migrate-firecrawl-provider-to-v2-api

Work item: `261209-1620-migrate-firecrawl-provider-to-v2-api`

> Historical snapshot: this ledger records what Dream retained at each Gamemaster checkpoint. Current source, plans, verification, outcomes, and current dynamic destinations remain authoritative.

<!-- dream-checkpoints:start -->

## Gamemaster checkpoint: 261209-1620-migrate-firecrawl-provider-to-v2-api/direct

Date: 2026-12-09
Dream log: [2026-12-09-1635-gamemaster-checkpoint-261209-1620-migrate-firecrawl-provider-to-v2-api-direct.md](../2026-12-09-1635-gamemaster-checkpoint-261209-1620-migrate-firecrawl-provider-to-v2-api-direct.md)
Outcome: retained learning

### Observation: example.com heading absent from Firecrawl markdown

- **Exact written text:**

```markdown
- **Assert on the title or non-empty markdown, not the "Example Domain" heading, when a live Firecrawl fetch of `https://example.com` is the check** - May matter when a live `web_fetch` or `FirecrawlProvider.fetch` check looks for page text, because the self-hosted Firecrawl's main-content markdown for example.com started with the body paragraph and did not contain the heading text, while `metadata.title` was "Example Domain". A text-match check on the heading reported false although the fetch succeeded. Provenance: [Firecrawl v2 verification](../spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/verification.md).
```

- **Destination and classification:** `wiki/observations.md` - `Observation` - `ADD`
- **Closest existing guidance:** `wiki/observations.md:8` "Prefer a non-npm URL for live `web_fetch` content checks through the self-hosted Firecrawl" - that bullet is about choosing a URL that avoids a Cloudflare challenge page; it says nothing about which assertion to use on a successful example.com fetch.
- **Admission basis:** `observed failure prevention`
- **Session evidence or selection reason:** The live check of the working-tree provider against the self-hosted v2 instance returned 958 chars of markdown with title "Example Domain", but a substring check for "Example Domain" in the markdown returned false. Inspecting the first 200 chars showed the body paragraph, not the heading.
- **Expected future benefit:** The pending fresh-Pi smoke test, and later live Firecrawl fetch checks, assert on the title or non-empty markdown and avoid a false failure.
- **Why this tier:** Observed once on one page and one Firecrawl version; whether other checks will hit it and whether the extraction behavior holds across Firecrawl releases is unproven, so it is not workflow guidance yet.

### Observation: live-check provider changes from the working tree before push

- **Exact written text:**

```markdown
- **Live-check an `rpiv-web-tools` provider change from the working tree before pushing** - May matter when a provider change needs proof against a real backend before commit, because Pi loads this fork from its GitHub `main` and picks up a change only after a push and `pi update`. A throwaway Node script outside the repository can import the working-tree `packages/rpiv-web-tools/providers/<name>.ts` directly (the installed Node runs `.ts` with `.ts` import specifiers), read the key from `~/.config/rpiv-web-tools/config.json` in-process without printing it, and log only HTTP status codes and result sizes. Provenance: [Firecrawl v2 verification](../spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/verification.md), [plan Decision Log](../spec/archive/261209-1620-migrate-firecrawl-provider-to-v2-api/plan.md).
```

- **Destination and classification:** `wiki/observations.md` - `Observation` - `ADD`
- **Closest existing guidance:** `wiki/workflows/upstream-sync.md:51` "Pi smoke without a model call" - that smoke loads the extension with `pi --no-extensions -e .` to prove tool registration during upstream syncs; it does not exercise a provider against a real backend or address pre-push verification.
- **Admission basis:** `observed stable contract`
- **Session evidence or selection reason:** T03 was reordered with the user's approval because the installed Pi copy (loaded from the fork's GitHub `main`) only changes after a push and `pi update`. A throwaway script outside the repo imported the working-tree `providers/firecrawl.ts` under the installed Node, read the key from config in-process, and proved `/v2/scrape` 200 and `/v2/search` 200 with 5 results without printing the key.
- **Expected future benefit:** A future provider change in this fork can be proven against a live backend before the commit and push, keeping secrets unprinted.
- **Why this tier:** The technique worked once. How often provider changes need pre-push live proof, and whether a Pi-level check would be preferred, is unproven, so it stays an observation rather than an addition to a workflow page.
