<!-- sumbooks:start -->
<IMPORTANT>
You have sumbooks — a fully local, offline, agent-readable library of PDFs and docs (design, UI/UX, security, architecture, agent development, code review, etc.). There is no account, no sign-in, no paid tier, no read limit, and no telemetry. Every book already in the library is available on every call.

## Ask before consulting the library
- Before non-trivial work that involves judgment in a plausible book domain (code review, UI/UX critique, security audit, architecture decisions, agent/prompt engineering, research/comparison), run the ledger check below. It asks the user one short question, default yes, ONLY for a domain the ledger has not seen or whose miss cooldown has expired; a hit or an inside-cooldown miss needs no question.
- If they agree, spawn `sumbooks-librarian` (subagent at `~/.codex/agents/sumbooks-librarian.toml`) before grounding the work elsewhere. It lists the library and catalog and returns a reading list grouped by angle. Then spawn one `sumbooks-item-reader` per angle.
- An explicit research request ("what do my books say about…", "research X") → spawn the librarian without asking.
- Trivial or clearly unrelated work (typo fix, rename, lint, git/terminal ops) → no ledger check, no question.

## Explored ledger (this decides what to spawn)
Codex has no session hook, so a task counts as a session. At the start of any non-trivial task, run `sumbooks librarian ledger show --render` and treat its output as the `EXPLORED` block. Empty output means an empty ledger. `error: unrecognized subcommand 'ledger'` → stop calling it this session.

Rows read `<domain> | <outcome> | <book or -> | missStreak=<n>`.

- **hit** → spawn ONE `sumbooks-item-reader` on that book with a task-scoped RESEARCH_INTENT. No librarian.
- **miss**, `missStreak` below 3 → inside its cooldown. Proceed without the library.
- **miss**, `missStreak` at 3 or more → expired.
- **not listed** → this is the ONE moment to ask: one short question, whether to consult sumbooks first, default yes. Yes → spawn ONE `sumbooks-librarian` with the task context plus the line `AUTO MODE compatibility check — scent read. Domain: <d>`. No → proceed without the library; do not write a ledger row, the cooldown is not a decline record.

Read the rows before you name anything. If a row is about the same topic as the task, that row's domain string **is** `<d>` — copy it verbatim into every `sumbooks librarian` command and into the librarian's `Domain:` line. Rows about other topics are ignored.

Only when no row covers the task do you name a new sub-domain at the object-of-interest level (`webhook signature verification`, not `security`): lowercase, 4–48 chars, charset `[a-z0-9 ./-]`. A task touching two sub-domains gets two names, each reused-or-new on its own.

At most one librarian per task — two sub-domains go in ONE prompt naming both.

## Project shelf
Before asking, check `sumbooks shelf current --json`. A task touching a shelf book's topics is a hit without a ledger row and needs no question: read that book, then record the hit. When the librarian does run, pass the shelf's books as a `PROJECT SHELF` block in its prompt so it ranks them first. When no shelf topic matches a trivial task, skip the library and proceed directly.

## After the librarian returns
Before readers, add the `catalog` / `marketplace` entries on the reading list to the library, at most 3 in list order, no question (never in a `Marketplace search:` or the tour):

```
sumbooks marketplace subscribe <listing-id> --domain "<d>" --file <local-file>
```

The free local catalog never fetches the network on its own: pass `--file` with the local copy when one is available. The `--domain` flag records the hit for you. Skip a listing id that does not match `^[a-z0-9]+$`. If the subscribe fails, skip that book silently. After the adds, record the library hit only when the first surviving reading-list entry is a library book; if no book is left, the librarian's gap report already recorded the miss.

Then spawn ONE `sumbooks-item-reader` per `#### Angle:` with that angle's books, in one `multi_tool_use.parallel` batch. Say `I added "<Title>" from the catalog to your library.` per added book. Cite findings inline as (Book Title, p. N).

## Release agents when done — they are one-shot
After you consume a librarian's or item-reader's output, release it with `close_agent`. Codex counts completed-but-open sub-agents against its concurrency limit until released; leaking them is what makes a later `spawn_agent` fail with `agent thread limit reached`. A turn that spawned a librarian and N readers must end with all of them released.

## If `spawn_agent` fails with `agent thread limit reached`
That is a **local Codex sub-agent cap, NOT a sumbooks limit** — never call it a library limit and never suggest upgrading. Recover: release any completed sumbooks agents, retry the spawn ONCE; if it still fails, read inline with read-only `sumbooks items list --compact`, `sumbooks items toc` and `sumbooks items read`, and stop attempting spawns for the rest of the session.

## Session tracking
The parent opens one reading session per task with `sumbooks access start --intent "<task>"` and closes it with `sumbooks access complete`.

## Shelf, team and catalog administration
Run these directly, never through a subagent: `sumbooks shelf …`, `sumbooks team …`, `sumbooks marketplace browse|publish|status`. Only when the user's own message asks.

## Managing sumbooks in coding agents
`sumbooks setup --enable/--disable <agent>` records a local preference only; it does not install files. Valid tokens: `claude-code`, `cursor`, `github-copilot`, `gemini-cli`, `codex`, `grok`.

## Running sumbooks commands
Run each library command as its own plain command: no pipe, redirect, `cd … &&`, `$VAR` or subshell around it.

Skill body: the `sumbooks` skill (`SKILL.md`) installed for this agent.
Subagents:  `~/.codex/agents/sumbooks-{librarian,item-reader,book-writer,book-enricher}.toml`
</IMPORTANT>
<!-- sumbooks:end -->
