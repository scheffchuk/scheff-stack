#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DEFAULT_MAX_AGENTS_LINES = 120;
const ZERO_SHA = /^0+$/;

const ALLOWED_EXACT = new Set([
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "CODING_STANDARDS.md",
  "GLOSSARY.md",
  "PRINCIPLES.md",
  "PRODUCT.md",
  "DESIGN.md",
  "SECURITY.md",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  "LICENSE.md",
]);

const DEFAULT_ALLOWED_PREFIXES = [
  "docs/",
  ".github/",
  "skills/",
  ".agents/skills/",
];

function isAllowedMarkdown(filePath, allowedPrefixes) {
  if (!/\.mdx?$/i.test(filePath)) return true;
  if (ALLOWED_EXACT.has(filePath)) return true;
  return allowedPrefixes.some((prefix) => filePath.startsWith(prefix));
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

function revParse(ref, cwd) {
  return git(["rev-parse", `${ref}^{commit}`], cwd).trim();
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

function resolveOriginHead(cwd) {
  try {
    return git(
      ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"],
      cwd,
    ).trim();
  } catch {
    return null;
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

  if (process.env.GITHUB_BASE_REF) {
    const prCandidates = [
      `origin/${process.env.GITHUB_BASE_REF}`,
      process.env.GITHUB_BASE_REF,
    ];
    for (const candidate of prCandidates) {
      if (refExists(candidate, cwd) && hasMergeBase(candidate, cwd)) {
        return candidate;
      }
    }
    console.error(
      `Could not resolve PR target branch GITHUB_BASE_REF="${process.env.GITHUB_BASE_REF}". Configure actions/checkout with fetch-depth: 0.`,
    );
    process.exit(1);
  }

  const beforeSha = process.env.GITHUB_EVENT_BEFORE;
  if (
    beforeSha &&
    !ZERO_SHA.test(beforeSha) &&
    refExists(beforeSha, cwd) &&
    hasMergeBase(beforeSha, cwd)
  ) {
    return beforeSha;
  }

  const candidates = [];
  const originHead = resolveOriginHead(cwd);
  if (originHead) candidates.push(originHead);
  candidates.push("origin/main", "origin/master", "main", "master");

  const headSha = refExists("HEAD", cwd) ? revParse("HEAD", cwd) : null;
  for (const candidate of candidates) {
    if (refExists(candidate, cwd) && hasMergeBase(candidate, cwd)) {
      if (headSha && revParse(candidate, cwd) === headSha) {
        if (refExists("HEAD~1", cwd)) {
          return "HEAD~1";
        }
        return candidate;
      }
      return candidate;
    }
  }

  if (process.env.CI) {
    if (refExists("HEAD~1", cwd)) {
      return "HEAD~1";
    }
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
      if (existsSync(join(cwd, filePath))) {
        files.add(filePath);
      }
    }
  }

  const staged = git(
    ["diff", "--cached", "--name-only", "--no-renames", "--diff-filter=A", "-z"],
    cwd,
  );
  for (const filePath of parseNullDelimited(staged)) {
    if (existsSync(join(cwd, filePath))) {
      files.add(filePath);
    }
  }

  const untracked = git(
    ["ls-files", "--others", "--exclude-standard", "-z"],
    cwd,
  );
  for (const filePath of parseNullDelimited(untracked)) {
    if (existsSync(join(cwd, filePath))) {
      files.add(filePath);
    }
  }

  return [...files].sort();
}

function checkInstructionBudgets(cwd, maxLines) {
  const results = [];
  for (const fileName of ["AGENTS.md", "CLAUDE.md"]) {
    const filePath = join(cwd, fileName);
    if (!existsSync(filePath)) continue;
    if (fileName === "CLAUDE.md" && lstatSync(filePath).isSymbolicLink()) {
      continue;
    }
    const content = readFileSync(filePath, "utf8");
    const lineCount =
      content.length === 0
        ? 0
        : content.replace(/\r?\n$/, "").split(/\r?\n/).length;
    results.push({
      fileName,
      lineCount,
      exceeded: lineCount > maxLines,
    });
  }
  return results;
}

const args = process.argv.slice(2);
let explicitBase;
let maxAgentsLines = DEFAULT_MAX_AGENTS_LINES;
const allowedPrefixes = [...DEFAULT_ALLOWED_PREFIXES];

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
  } else if (args[i] === "--allow") {
    const next = args[i + 1];
    if (!next || next.startsWith("--")) {
      console.error("Missing value for --allow <prefix>.");
      process.exit(1);
    }
    allowedPrefixes.push(next.endsWith("/") ? next : `${next}/`);
    i += 1;
  } else {
    console.error(`Unknown argument: ${args[i]}`);
    process.exit(1);
  }
}

const repoRoot = resolveRepoRoot();
const baseRef = resolveBaseRef(explicitBase, repoRoot);
const addedFiles = listAddedFiles(baseRef, repoRoot);
const violations = addedFiles.filter(
  (filePath) => !isAllowedMarkdown(filePath, allowedPrefixes),
);
const budgets = checkInstructionBudgets(repoRoot, maxAgentsLines);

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

for (const budget of budgets) {
  if (budget.exceeded) {
    failed = true;
    console.error(
      `${budget.fileName} exceeds line budget (${budget.lineCount} > ${maxAgentsLines} lines).`,
    );
    console.error(
      "Encode recurring rules as strict types, Oxlint rules, path boundaries, or tests instead of growing instruction files.",
    );
  }
}

if (failed) {
  process.exit(1);
}

const budgetSummary =
  budgets.length > 0
    ? `; ${budgets.map((b) => `${b.fileName} ${b.lineCount}/${maxAgentsLines} lines`).join(", ")}`
    : "";
console.log(
  `Markdown allowlist clean (${addedFiles.length} added/untracked files checked${baseRef ? ` against ${baseRef}` : ""}${budgetSummary}).`,
);
