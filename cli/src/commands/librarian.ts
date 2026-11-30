import { Command } from "commander";
import { LibPaths, ensureLibLayout } from "../paths.js";
import { recordHit, recordGap, readLedger } from "../ledger.js";

export function registerLibrarianCommands(program: Command, getPaths: () => LibPaths) {
  const librarian = program.command("librarian");
  const ledger = librarian.command("ledger");

  ledger
    .command("show")
    .option("--render", "print the EXPLORED block agents read at task start")
    .option("--json", "JSON output")
    .action((opts) => {
      const p = getPaths();
      ensureLibLayout(p);
      const data = readLedger(p);
      const rows = Object.entries(data.domains).sort((a, b) =>
        a[1].lastRecordedAt < b[1].lastRecordedAt ? 1 : -1
      );
      if (opts.json) {
        console.log(JSON.stringify(data, null, 2));
        return;
      }
      if (opts.render) {
        if (rows.length === 0) return;
        console.log("EXPLORED (local ledger; missStreak < 3 means inside its cooldown):");
        for (const [domain, e] of rows.slice(0, 12)) {
          console.log(`${domain} | ${e.outcome} | ${e.bookId ?? "-"} | missStreak=${e.missStreak}`);
        }
        return;
      }
      if (rows.length === 0) {
        console.log("Ledger is empty.");
        return;
      }
      for (const [domain, e] of rows) {
        console.log(
          `${domain} | ${e.outcome} | ${e.bookId ?? "-"} | missStreak=${e.missStreak} | ${e.lastRecordedAt}`
        );
      }
    });

  ledger
    .command("record")
    .requiredOption("--domain <d>")
    .requiredOption("--outcome <hit|miss>")
    .option("--book <id>")
    .option("--title <t>")
    .action((opts) => {
      const p = getPaths();
      ensureLibLayout(p);
      if (opts.outcome !== "hit") {
        console.error('Error: "librarian ledger record" currently supports --outcome hit; use "librarian report-gap" to record a miss.');
        process.exitCode = 1;
        return;
      }
      recordHit(p, opts.domain, opts.book ?? null, opts.title ?? null);
      console.log(`Recorded hit for domain "${opts.domain}".`);
    });

  librarian
    .command("report-gap")
    .requiredOption("--intent <text>")
    .requiredOption("--category <c>")
    .requiredOption("--subcategory <sc>")
    .option("--suggested-title <t>")
    .option("--suggested-author <a>")
    .requiredOption("--domain <d>")
    .action((opts) => {
      const p = getPaths();
      ensureLibLayout(p);
      const result = recordGap(p, {
        intent: opts.intent,
        category: opts.category,
        subcategory: opts.subcategory,
        suggestedTitle: opts.suggestedTitle ?? null,
        suggestedAuthor: opts.suggestedAuthor ?? null,
        domain: opts.domain,
      });
      const key = opts.domain.trim().toLowerCase();
      console.log(`Recorded gap for domain "${opts.domain}". missStreak is now ${result.domains[key].missStreak}.`);
    });
}
