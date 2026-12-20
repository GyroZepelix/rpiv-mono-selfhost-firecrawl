# Wiki Index

Start here. Maintenance rules live in [AGENTS.md](AGENTS.md).

## Workflows

- [workflows/upstream-sync.md](workflows/upstream-sync.md): how to merge an upstream rpiv-mono release into this fork. Covers the fork customizations to keep, the conflict strategy, and the verification checks.
- [Web tools verification](conventions/web-tools-verification.md) - provider probes and installed routing. Before testing or activating `rpiv-web-tools` changes in Pi, read it.

## Issues and workarounds

Records of observed problems, their causes, and any fork workaround with its revert condition.

- [issues/agent-explanation-only-in-thinking-before-ask-user-question.md](issues/agent-explanation-only-in-thinking-before-ask-user-question.md): Claude 5.x emits the explanation before `ask_user_question` as a thinking block (a progress update under Pi's summarized display), so the user never sees it. Workaround: the configurable `visibleContextGuard` in `rpiv-ask-user-question` (off by default; refusals made the model give up on the tool). The page also covers when to revert.

## Research

- [Pi ChatGPT subscription routes and hosted search](research/pi-chatgpt-search.md): differences between `openai-codex` and `openai`, what Pi exposes, and how to distinguish search calls from citations.

## Observations

- [observations.md](observations.md): tentative findings whose recurrence or scope is still unproven. Read it when running Dream or Wiki Lint, not for normal task context.

## Dream history

- Episode catalog: [dreams/episodes.jsonl](dreams/episodes.jsonl). It holds one metadata line per immutable session log in `wiki/dreams/`. Load a narrative only when you need to recall that session.
- Per-spec checkpoint ledgers: `wiki/dreams/by-spec/<item-id>.md`. Each is an append-only history of Gamemaster checkpoints for one spec item. It is historical, not current guidance.
- Workflow retrospectives: `wiki/dreams/retrospectives/<item-id>.md`. Each is append-only evidence about the planning and lifecycle workflow for one spec item.
