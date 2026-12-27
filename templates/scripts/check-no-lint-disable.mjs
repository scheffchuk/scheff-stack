#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SOURCE_EXT_RE = /\.(?:[cm]?[jt]sx?)$/i;
const DISABLE_RE = /\b(?:eslint|oxlint)-disable(?:-next-line|-line)?\b/i;
const ALLOWED_TARGETED_DISABLE_RE =
  /^\s*(?:\/\/|\/\*)\s*(?:eslint|oxlint)-disable(?:-next-line|-line)\s+[\w/@-]+(?:\s*,\s*[\w/@-]+)*\s+--\s+https:\/\/(?!localhost(?::|\/|$)|127\.0\.0\.1(?::|\/|$)|0\.0\.0\.0(?::|\/|$)|\[::1\])(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/\S*)?\s*(?:\*\/)?\s*$/i;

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
    if (DISABLE_RE.test(line) && !ALLOWED_TARGETED_DISABLE_RE.test(line)) {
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
