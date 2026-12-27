#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DEFAULT_MAX_AGENTS_LINES = 120;

const ALLOWED_EXACT = new Set([
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "PRINCIPLES.md",
  "PRODUCT.md",
  "DESIGN.md",
  "SECURITY.md",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  "LICENSE.md",
]);

const ALLOWED_PREFIXES = ["docs/", ".github/", "skills/"];

function isAllowedMarkdown(filePath) {
  if (!/\.mdx?$/i.test(filePath)) return true;
  if (ALLOWED_EXACT.has(filePath)) return true;
  return ALLOWED_PREFIXES.some((prefix) => filePath.startsWith(prefix));
}

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function refExists(ref, cwd) {
  try {
    execFileSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], {
      cwd,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function hasMergeBase(baseRef, cwd) {
  try {
    execFileSync("git", ["merge-base", baseRef, "HEAD"], {
      cwd,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function resolveRepoRoot() {
  return execFileSync("git", ["rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim();
}

function resolveBaseRef(explicitBase, cwd) {
  if (explicitBase !== undefined) {
    if (!refExists(explicitBase, cwd) || !hasMergeBase(explicitBase, cwd)) {
      console.error(
        `Invalid or unreachable --base ref "${explicitBase}" (ensure git history is fetched with fetch-depth: 0).`,
      );
      process.exit(1);
    }
    return explicitBase;
  }

  const candidates = [];
  if (process.env.GITHUB_BASE_REF) {
    candidates.push(
      `origin/${process.env.GITHUB_BASE_REF}`,
      process.env.GITHUB_BASE_REF,
    );
  }
  candidates.push("origin/main", "origin/master", "main", "master");

  for (const candidate of candidates) {
    if (refExists(candidate, cwd) && hasMergeBase(candidate, cwd)) {
      return candidate;
    }
  }

  if (process.env.CI || process.env.GITHUB_BASE_REF) {
    console.error(
      "Could not resolve a merge-base ref in CI. Configure actions/checkout with fetch-depth: 0 or pass --base <ref>.",
    );
    process.exit(1);
  }
  return null;
}

function parseNullDelimited(output) {
  return output.split("\0").filter((entry) => entry.length > 0);
}

function listAddedFiles(baseRef, cwd) {
  const files = new Set();
  if (baseRef) {
    const out = git(
      [
        "diff",
        "--name-only",
        "--no-renames",
        "--diff-filter=A",
        "-z",
        `${baseRef}...HEAD`,
      ],
      cwd,
    );
    for (const filePath of parseNullDelimited(out)) {
      files.add(filePath);
    }
  }

  const staged = git(
    ["diff", "--cached", "--name-only", "--no-renames", "--diff-filter=A", "-z"],
    cwd,
  );
  for (const filePath of parseNullDelimited(staged)) {
    files.add(filePath);
  }

  const untracked = git(
    ["ls-files", "--others", "--exclude-standard", "-z"],
    cwd,
  );
  for (const filePath of parseNullDelimited(untracked)) {
    files.add(filePath);
  }

  return [...files].sort();
}

function checkAgentsLineBudget(cwd, maxLines) {
  const agentsPath = join(cwd, "AGENTS.md");
  if (!existsSync(agentsPath)) {
    return { exists: false, lineCount: 0, exceeded: false };
  }
  const content = readFileSync(agentsPath, "utf8");
  const lineCount =
    content.length === 0 ? 0 : content.replace(/\r?\n$/, "").split(/\r?\n/).length;
  return { exists: true, lineCount, exceeded: lineCount > maxLines };
}

const args = process.argv.slice(2);
let explicitBase;
let maxAgentsLines = DEFAULT_MAX_AGENTS_LINES;
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--base") {
    const next = args[i + 1];
    if (!next || next.startsWith("--")) {
      console.error("Missing value for --base <ref>.");
      process.exit(1);
    }
    explicitBase = next;
    i += 1;
  } else if (args[i] === "--max-agents-lines") {
    const next = args[i + 1];
    if (!next || !/^[1-9]\d*$/.test(next)) {
      console.error("Invalid value for --max-agents-lines <positive-integer>.");
      process.exit(1);
    }
    maxAgentsLines = Number.parseInt(next, 10);
    i += 1;
  } else {
    console.error(`Unknown argument: ${args[i]}`);
    process.exit(1);
  }
}

const repoRoot = resolveRepoRoot();
const baseRef = resolveBaseRef(explicitBase, repoRoot);
const addedFiles = listAddedFiles(baseRef, repoRoot);
const violations = addedFiles.filter((filePath) => !isAllowedMarkdown(filePath));
const agentsBudget = checkAgentsLineBudget(repoRoot, maxAgentsLines);

let failed = false;
if (violations.length > 0) {
  failed = true;
  console.error("Unsolicited markdown files detected outside allowlist:");
  for (const filePath of violations) {
    console.error(`  - ${filePath}`);
  }
  console.error(
    "Move intentional documentation under docs/ or remove stray agent notes before shipping.",
  );
}

if (agentsBudget.exceeded) {
  failed = true;
  console.error(
    `AGENTS.md exceeds line budget (${agentsBudget.lineCount} > ${maxAgentsLines} lines).`,
  );
  console.error(
    "Encode recurring rules as strict types, Oxlint rules, path boundaries, or tests instead of growing AGENTS.md.",
  );
}

if (failed) {
  process.exit(1);
}

const agentsSummary = agentsBudget.exists
  ? `; AGENTS.md ${agentsBudget.lineCount}/${maxAgentsLines} lines`
  : "";
console.log(
  `Markdown allowlist clean (${addedFiles.length} added/untracked files checked${baseRef ? ` against ${baseRef}` : ""}${agentsSummary}).`,
);
