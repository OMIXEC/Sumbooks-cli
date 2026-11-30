#!/usr/bin/env node
// Generate the Codex and GitHub Copilot variants from the canonical Claude Code
// agents and skill. Run after editing agents/*.md or SKILL.md:
//
//   node scripts/build-variants.mjs
//
// The generated files are committed so a manual install only needs the copy step.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const AGENTS = [
  { file: "librarian", model: "haiku" },
  { file: "item-reader" },
  { file: "book-writer" },
  { file: "book-enricher" },
];

function parseFrontmatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!match) throw new Error("file has no frontmatter");
  const frontmatter = match[1] ?? "";
  const description = frontmatter
    .split("\n")
    .find((line) => /^description:\s*/.test(line))
    ?.replace(/^description:\s*/, "")
    .trim();
  if (!description) throw new Error("frontmatter has no description");
  return { frontmatter, description, body: (match[2] ?? "").trim() };
}

function codexToml(agent, description, body) {
  const lines = [
    `name = "sumbooks-${agent.file}"`,
    `description = ${JSON.stringify(description)}`,
  ];
  if (agent.model) lines.push(`model = "${agent.model}"`);
  lines.push('tools = ["shell"]', `prompt = '''`, body, `'''`, "");
  return lines.join("\n");
}

function copilotAgent(agent, description, body) {
  return [
    "---",
    `name: sumbooks-${agent.file}`,
    `description: ${JSON.stringify(description)}`,
    'tools: ["shell"]',
    "---",
    body,
    "",
  ].join("\n");
}

function skillVariant(host, frontmatter, body) {
  const adapter = {
    codex: [
      "## Codex adapter",
      "",
      "You run on Codex. The four subagents are `sumbooks-librarian`, `sumbooks-item-reader`,",
      "`sumbooks-book-writer` and `sumbooks-book-enricher` (TOML files under",
      "`~/.codex/agents/`). Start readers with `spawn_agent`, and release each one with",
      "`close_agent` after you consume its output. Codex has no session hook: at the start",
      "of a non-trivial task run `sumbooks librarian ledger show --render` yourself and",
      "treat its output as the `EXPLORED` block.",
    ].join("\n"),
    "github-copilot": [
      "## GitHub Copilot adapter",
      "",
      "You run on GitHub Copilot. The four subagents are `sumbooks-librarian`,",
      "`sumbooks-item-reader`, `sumbooks-book-writer` and `sumbooks-book-enricher`",
      "(`.agent.md` files under `~/.copilot/agents/`). Start them with the `task` tool:",
      "`agent_type` set to the agent name, `name` the same, a short `description`, the full",
      "`prompt`, and `mode: \"sync\"`. There is nothing to close. Copilot has no session",
      "hook: at the start of a non-trivial task run `sumbooks librarian ledger show --render`",
      "yourself and treat its output as the `EXPLORED` block.",
    ].join("\n"),
  }[host];
  return [`---\n${frontmatter}\n---`, adapter, "---", body, ""].join("\n");
}

function main() {
  const skillRaw = fs.readFileSync(path.join(root, "SKILL.md"), "utf8");
  const { frontmatter: skillFrontmatter, body: skillBody } = parseFrontmatter(skillRaw);

  for (const agent of AGENTS) {
    const raw = fs.readFileSync(path.join(root, "agents", `${agent.file}.md`), "utf8");
    const { description, body } = parseFrontmatter(raw);
    if (body.includes("'''")) throw new Error(`${agent.file}: body contains a TOML literal terminator`);

    fs.mkdirSync(path.join(root, "variants", "codex", "agents"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "variants", "codex", "agents", `sumbooks-${agent.file}.toml`),
      codexToml(agent, description, body),
      "utf8"
    );

    fs.mkdirSync(path.join(root, "variants", "github-copilot", "agents"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "variants", "github-copilot", "agents", `sumbooks-${agent.file}.agent.md`),
      copilotAgent(agent, description, body),
      "utf8"
    );
  }

  for (const host of ["codex", "github-copilot"]) {
    fs.writeFileSync(
      path.join(root, "variants", host, "SKILL.md"),
      skillVariant(host, skillFrontmatter, skillBody),
      "utf8"
    );
  }

  console.log(`Generated ${AGENTS.length} Codex TOML, ${AGENTS.length} Copilot agents and 2 skill variants.`);
}

main();
