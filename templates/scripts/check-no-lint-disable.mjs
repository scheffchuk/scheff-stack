#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SOURCE_EXT_RE = /\.(?:[cm]?[jt]sx?)$/i;
const DISABLE_RE = /\b(?:eslint|oxlint)-disable(?:-next-line|-line)?\b/gi;
const RULE_LIST = String.raw`[\w/@-]+(?:\s*,\s*[\w/@-]+)*`;
const LINE_URL = String.raw`https:\/\/(?!localhost(?::|\/|$)|127\.0\.0\.1(?::|\/|$)|0\.0\.0\.0(?::|\/|$)|\[::1\])(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/\S*)?`;
const BLOCK_URL = String.raw`https:\/\/(?!localhost(?::|\/|$)|127\.0\.0\.1(?::|\/|$)|0\.0\.0\.0(?::|\/|$)|\[::1\])(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/(?:(?!\*\/)\S)*)?`;

const ALLOWED_NEXT_LINE_SLASH_RE = new RegExp(
  String.raw`^\s*\/\/\s*(?:eslint|oxlint)-disable-next-line\s+${RULE_LIST}\s+--\s+${LINE_URL}\s*$`,
  "i",
);
const ALLOWED_NEXT_LINE_BLOCK_RE = new RegExp(
  String.raw`^\s*\/\*\s*(?:eslint|oxlint)-disable-next-line\s+${RULE_LIST}\s+--\s+${BLOCK_URL}\s*\*\/\s*$`,
  "i",
);
const ALLOWED_SAME_LINE_SLASH_RE = new RegExp(
  String.raw`\/\/\s*(?:eslint|oxlint)-disable-line\s+${RULE_LIST}\s+--\s+${LINE_URL}\s*$`,
  "i",
);
const ALLOWED_SAME_LINE_BLOCK_RE = new RegExp(
  String.raw`\/\*\s*(?:eslint|oxlint)-disable-line\s+${RULE_LIST}\s+--\s+${BLOCK_URL}\s*\*\/\s*$`,
  "i",
);

function isAllowedDisableLine(line) {
  const matches = line.match(DISABLE_RE);
  if (!matches) return true;
  if (matches.length !== 1) return false;
  return (
    ALLOWED_NEXT_LINE_SLASH_RE.test(line) ||
    ALLOWED_NEXT_LINE_BLOCK_RE.test(line) ||
    ALLOWED_SAME_LINE_SLASH_RE.test(line) ||
    ALLOWED_SAME_LINE_BLOCK_RE.test(line)
  );
}

const DEFAULT_IGNORE_PREFIXES = [
  "convex/_generated/",
  "src/components/ui/",
  "components/ui/",
  "tools/oxlint/",
  "dist/",
  ".next/",
  ".output/",
  ".tanstack/",
  "coverage/",
  "node_modules/",
];

const DEFAULT_IGNORE_PATTERNS = [/\.gen\.ts$/i, /(?:^|\/)next-env\.d\.ts$/i];

function resolveRepoRoot() {
  return execFileSync("git", ["rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim();
}

function listCandidateFiles(cwd) {
  const out = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd, encoding: "utf8" },
  );
  return out
    .split("\0")
    .filter((entry) => entry.length > 0 && SOURCE_EXT_RE.test(entry));
}

function isIgnored(filePath, ignorePrefixes) {
  if (ignorePrefixes.some((prefix) => filePath.startsWith(prefix))) {
    return true;
  }
  return DEFAULT_IGNORE_PATTERNS.some((re) => re.test(filePath));
}

const args = process.argv.slice(2);
const ignorePrefixes = [...DEFAULT_IGNORE_PREFIXES];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--ignore") {
    const next = args[i + 1];
    if (!next || next.startsWith("--")) {
      console.error("Missing value for --ignore <prefix>.");
      process.exit(1);
    }
    ignorePrefixes.push(next.endsWith("/") ? next : `${next}/`);
    i += 1;
  } else {
    console.error(`Unknown argument: ${args[i]}`);
    process.exit(1);
  }
}

const repoRoot = resolveRepoRoot();
const files = listCandidateFiles(repoRoot).filter(
  (filePath) => !isIgnored(filePath, ignorePrefixes),
);

const violations = [];
for (const filePath of files) {
  const fullPath = join(repoRoot, filePath);
  if (!existsSync(fullPath)) continue;
  const lines = readFileSync(fullPath, "utf8").split(/\r?\n/);
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    if (!isAllowedDisableLine(line)) {
      violations.push(`${filePath}:${idx + 1}: ${line.trim()}`);
    }
  }
}

if (violations.length > 0) {
  console.error(
    "Lint disable directives without an external https:// URL are banned:",
  );
  for (const hit of violations) {
    console.error(`  - ${hit}`);
  }
  console.error(
    "Fix the underlying violation instead of disabling Oxlint/ESLint guardrails.",
  );
  process.exit(1);
}

console.log(`Lint-disable check clean (${files.length} source files checked).`);
