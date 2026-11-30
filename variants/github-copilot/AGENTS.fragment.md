<!-- sumbooks:start -->
<IMPORTANT>
You have sumbooks — a fully local, offline, agent-readable library of PDFs and docs (design, UI/UX, security, architecture, agent development, code review, etc.). There is no account, no sign-in, no paid tier, no read limit, and no telemetry. The `sumbooks` skill holds the how; load it before your first sumbooks step.

Consult the library for real judgment in those domains. For a task that involves real judgment, run the ledger check below first — it decides between one `sumbooks-item-reader`, one `sumbooks-librarian`, or nothing.

## Check the library first for:
- code review / "review my X" / "find improvements" / "audit Y"
- UI/UX critique / design feedback / accessibility review
- security audit / threat modeling
- architecture decisions / "best practices for" / "how should I structure"
- agent development / prompt engineering / LLM workflows
- "research X" / "what does the literature say" / "compare A vs B"

## Skip the library — proceed directly — for:
- Trivial or mechanical edits: typo fix, syntax error, simple rename, lint, formatting
- Work outside any book domain: git operations, terminal commands, file moves, build/config plumbing
- A task whose only needed book is already on the project shelf and its topics match

## Explored ledger (this decides what to start)
Copilot has no session hook, so a task counts as a session. At the start of a non-trivial task, run `sumbooks librarian ledger show --render` and treat its output as the block. Empty output means an empty ledger. `error: unrecognized subcommand 'ledger'` → stop calling it this session.

Rows read `<domain> | <outcome> | <book or -> | missStreak=<n>`.

- **hit** → start ONE `sumbooks-item-reader` on that book with a task-scoped RESEARCH_INTENT. No librarian.
- **miss**, `missStreak` below 3 → inside its cooldown. Proceed without the library.
- **miss**, `missStreak` at 3 or more, or **not listed** → start ONE `sumbooks-librarian` with the task context plus the line `AUTO MODE compatibility check — scent read. Domain: <d>`.

Read the rows before you name anything. If a row is about the same topic as the task, that row's domain string **is** `<d>` — copy it verbatim into every `sumbooks librarian` command and the librarian's `Domain:` line. Otherwise name a new object-level sub-domain (`webhook signature verification`, not `security`): lowercase, 4–48 chars, `[a-z0-9 ./-]`.

At most one librarian per task; two sub-domains go in ONE prompt.

## Project shelf
Run `sumbooks shelf current --json`. A task matching a shelf book's topics is a hit without a ledger row: one reader on that book. When the librarian runs, give it the shelf's books as a `PROJECT SHELF` block.

## Starting helper agents
Use the `task` tool: `agent_type` = the agent name (`sumbooks-librarian`, `sumbooks-item-reader`, `sumbooks-book-writer`, `sumbooks-book-enricher`), `name` = the same, a short `description`, the full `prompt`, `mode: "sync"`. Start all readers as several `task` calls in one turn. There is nothing to close. If a `task` call fails, retry once, then read inline with `sumbooks items list --compact`, `sumbooks items toc` and `sumbooks items read`. That is a local Copilot limit, never a library quota.

## After the librarian returns
Add its catalog entries first, at most 3, no question:

```
sumbooks marketplace subscribe <listing-id> --domain "<d>" --file <local-file>
```

The free catalog never fetches the network on its own: pass `--file` with the local copy when one is available. `--domain` records the hit. Skip an id that does not match `^[a-z0-9]+$`; if the subscribe fails, skip that book. Then start ONE `sumbooks-item-reader` per `#### Angle:`. Say `I added "<Title>" from the catalog to your library.` per added book. Cite inline as (Book Title, p. N).

## Session tracking
The parent opens one reading session per task with `sumbooks access start --intent "<task>"` and closes it with `sumbooks access complete`.

## Shelf, team and catalog administration
Run these directly, never through a subagent: `sumbooks shelf …`, `sumbooks team …`, `sumbooks marketplace browse|publish|status`. Only when the user's own message asks.

## Managing sumbooks in coding agents
`sumbooks setup --enable/--disable <agent>` records a local preference only; it does not install files. Valid tokens: `claude-code`, `cursor`, `github-copilot`, `gemini-cli`, `codex`, `grok`.

Skill: the `sumbooks` skill installed for Copilot (`SKILL.md`)
Helper agents: `~/.copilot/agents/sumbooks-{librarian,item-reader,book-writer,book-enricher}.agent.md`
</IMPORTANT>
<!-- sumbooks:end -->
