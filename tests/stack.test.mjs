import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

import guardrailsPlugin from "../templates/oxlint/guardrails.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function makeTmp(prefix) {
  return mkdtempSync(join(tmpdir(), prefix));
}

function initGitRepo(dir) {
  execFileSync("git", ["init", "-b", "main"], { cwd: dir, stdio: "ignore" });
  execFileSync("git", ["config", "user.email", "test@example.com"], {
    cwd: dir,
    stdio: "ignore",
  });
  execFileSync("git", ["config", "user.name", "Test"], {
    cwd: dir,
    stdio: "ignore",
  });
}

function runRule(ruleName, { comments = [], nodes = [], options = [] }) {
  const reports = [];
  const rule = guardrailsPlugin.rules[ruleName];
  const visitors = rule.create({
    options,
    sourceCode: { getAllComments: () => comments },
    report(entry) {
      reports.push(entry);
    },
  });
  if (visitors.Program) visitors.Program();
  for (const step of nodes) {
    const fn = visitors[step.visit];
    if (fn) fn(step.node);
  }
  return reports;
}

test("install.sh rejects unknown flags without mutating HOME", () => {
  const home = makeTmp("scheff-home-");
  try {
    const res = spawnSync("bash", [join(REPO_ROOT, "install.sh"), "--chek"], {
      env: { ...process.env, HOME: home },
      encoding: "utf8",
    });
    assert.equal(res.status, 2);
    assert.deepEqual(readdirSync(home), []);

    const help = spawnSync("bash", [join(REPO_ROOT, "install.sh"), "--help"], {
      env: { ...process.env, HOME: home },
      encoding: "utf8",
    });
    assert.equal(help.status, 0);
    assert.deepEqual(readdirSync(home), []);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("install.sh backs up existing non-symlink files and passes --check", () => {
  const home = makeTmp("scheff-home-");
  try {
    mkdirSync(join(home, ".claude"), { recursive: true });
    writeFileSync(join(home, ".claude", "CLAUDE.md"), "custom instructions\n");
    mkdirSync(join(home, ".agents", "skills", "council"), { recursive: true });
    writeFileSync(
      join(home, ".agents", "skills", "council", "custom.txt"),
      "keep me\n",
    );

    const inst = spawnSync("bash", [join(REPO_ROOT, "install.sh")], {
      env: { ...process.env, HOME: home },
      encoding: "utf8",
    });
    assert.equal(inst.status, 0, inst.stderr);

    const claudeBackups = readdirSync(join(home, ".claude")).filter((f) =>
      f.startsWith("CLAUDE.md.bak."),
    );
    assert.equal(claudeBackups.length, 1);
    assert.equal(
      readFileSync(join(home, ".claude", claudeBackups[0]), "utf8"),
      "custom instructions\n",
    );

    const skillBackups = readdirSync(join(home, ".agents", "skills")).filter(
      (f) => f.startsWith("council.bak."),
    );
    assert.equal(skillBackups.length, 1);
    assert.equal(
      readFileSync(
        join(home, ".agents", "skills", skillBackups[0], "custom.txt"),
        "utf8",
      ),
      "keep me\n",
    );

    assert.equal(
      lstatSync(join(home, ".claude", "CLAUDE.md")).isSymbolicLink(),
      true,
    );

    const check = spawnSync(
      "bash",
      [join(REPO_ROOT, "install.sh"), "--check"],
      {
        env: { ...process.env, HOME: home },
        encoding: "utf8",
      },
    );
    assert.equal(check.status, 0, check.stdout + check.stderr);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("install.sh refuses to delete source when a skill root symlinks to repo skills/", () => {
  const home = makeTmp("scheff-home-");
  try {
    mkdirSync(join(home, ".claude"), { recursive: true });
    symlinkSync(join(REPO_ROOT, "skills"), join(home, ".claude", "skills"));

    const inst = spawnSync("bash", [join(REPO_ROOT, "install.sh")], {
      env: { ...process.env, HOME: home },
      encoding: "utf8",
    });
    assert.notEqual(inst.status, 0);
    assert.match(inst.stderr, /refusing to delete source/);
    assert.equal(existsSync(join(REPO_ROOT, "skills", "council", "SKILL.md")), true);
    assert.equal(
      readlinkSync(join(home, ".claude", "skills")),
      join(REPO_ROOT, "skills"),
    );
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("guardrails/no-prose-comments enforces external https:// URLs and multi-line directives", () => {
  const valid = runRule("no-prose-comments", {
    comments: [
      { type: "Line", value: " https://github.com/org/repo/issues/42", loc: {} },
      {
        type: "Line",
        value: " @ts-expect-error https://github.com/org/repo/issues/42",
        loc: {},
      },
      {
        type: "Line",
        value:
          " oxlint-disable-next-line typescript/no-explicit-any -- https://github.com/org/repo/issues/42",
        loc: {},
      },
      {
        type: "Block",
        value: "*\n * @vitest-environment jsdom\n ",
        loc: {},
      },
      { type: "Line", value: '/ <reference types="vitest" />', loc: {} },
    ],
  });
  assert.equal(valid.length, 0);

  const invalid = runRule("no-prose-comments", {
    comments: [
      { type: "Line", value: " explain why this works", loc: {} },
      { type: "Line", value: " hack http://localhost:3000", loc: {} },
      { type: "Line", value: " hack https://example.com/issue", loc: {} },
      {
        type: "Line",
        value: " @vitest-environment jsdom because tests broke",
        loc: {},
      },
    ],
  });
  assert.equal(invalid.length, 4);
});

test("guardrails/no-hot-path-allocations flags nested declarations, rest, and .map while allowing throw new Error", () => {
  const reports = runRule("no-hot-path-allocations", {
    nodes: [
      { visit: "FunctionDeclaration", node: { type: "FunctionDeclaration" } },
      { visit: "FunctionDeclaration", node: { type: "FunctionDeclaration" } },
      { visit: "FunctionDeclaration:exit", node: {} },
      {
        visit: "RestElement",
        node: { type: "RestElement", parent: { type: "TSFunctionType" } },
      },
      { visit: "RestElement", node: { type: "RestElement" } },
      {
        visit: "NewExpression",
        node: { type: "NewExpression", parent: { type: "ThrowStatement" } },
      },
      {
        visit: "NewExpression",
        node: { type: "NewExpression", parent: { type: "VariableDeclarator" } },
      },
      {
        visit: "CallExpression",
        node: {
          type: "CallExpression",
          callee: {
            type: "MemberExpression",
            computed: false,
            object: { type: "Identifier", name: "items" },
            property: { type: "Identifier", name: "map" },
          },
        },
      },
      { visit: "FunctionDeclaration:exit", node: {} },
    ],
  });
  assert.equal(reports.length, 4);
});

test("guardrails/no-direct-process-env catches destructuring, aliased process, and import.meta.env while allowing NODE_ENV and DEV", () => {
  const nodeEnvMember = {
    type: "MemberExpression",
    computed: false,
    object: { type: "Identifier", name: "process" },
    property: { type: "Identifier", name: "env" },
  };
  const nodeEnvParent = {
    type: "MemberExpression",
    computed: false,
    object: nodeEnvMember,
    property: { type: "Identifier", name: "NODE_ENV" },
  };
  nodeEnvMember.parent = nodeEnvParent;

  const metaEnvDev = {
    type: "MemberExpression",
    computed: false,
    object: {
      type: "MetaProperty",
      meta: { name: "import" },
      property: { name: "meta" },
    },
    property: { type: "Identifier", name: "env" },
  };
  metaEnvDev.parent = {
    type: "MemberExpression",
    computed: false,
    object: metaEnvDev,
    property: { type: "Identifier", name: "DEV" },
  };

  const metaEnvSecret = {
    type: "MemberExpression",
    computed: false,
    object: {
      type: "MetaProperty",
      meta: { name: "import" },
      property: { name: "meta" },
    },
    property: { type: "Identifier", name: "env" },
  };
  metaEnvSecret.parent = {
    type: "MemberExpression",
    computed: false,
    object: metaEnvSecret,
    property: { type: "Identifier", name: "VITE_SECRET" },
  };

  const reports = runRule("no-direct-process-env", {
    options: [{ checkImportMetaEnv: true }],
    nodes: [
      {
        visit: "ImportDeclaration",
        node: {
          source: { value: "node:process" },
          specifiers: [
            { type: "ImportDefaultSpecifier", local: { name: "proc" } },
          ],
        },
      },
      { visit: "MemberExpression", node: nodeEnvMember },
      { visit: "MemberExpression", node: metaEnvDev },
      { visit: "MemberExpression", node: metaEnvSecret },
      {
        visit: "MemberExpression",
        node: {
          type: "MemberExpression",
          computed: false,
          object: { type: "Identifier", name: "proc" },
          property: { type: "Identifier", name: "env" },
        },
      },
      {
        visit: "VariableDeclarator",
        node: {
          id: {
            type: "ObjectPattern",
            properties: [
              {
                type: "Property",
                computed: false,
                key: { type: "Identifier", name: "env" },
              },
            ],
          },
          init: { type: "Identifier", name: "process" },
        },
      },
    ],
  });
  assert.equal(reports.length, 3);
});

test("guardrails/no-raw-use-effect catches useLayoutEffect and aliased imports without flagging local helpers", () => {
  const reports = runRule("no-raw-use-effect", {
    nodes: [
      {
        visit: "ImportDeclaration",
        node: {
          source: { value: "react" },
          specifiers: [
            {
              type: "ImportSpecifier",
              imported: { type: "Identifier", name: "useEffect" },
              local: { name: "ue" },
            },
            { type: "ImportNamespaceSpecifier", local: { name: "R" } },
          ],
        },
      },
      {
        visit: "FunctionDeclaration",
        node: {
          id: { type: "Identifier", name: "useInsertionEffect" },
          parent: { type: "Program" },
        },
      },
      {
        visit: "FunctionDeclaration",
        node: {
          id: { type: "Identifier", name: "ue" },
          parent: { type: "BlockStatement" },
        },
      },
      {
        visit: "CallExpression",
        node: { callee: { type: "Identifier", name: "ue" } },
      },
      {
        visit: "CallExpression",
        node: {
          callee: {
            type: "MemberExpression",
            computed: false,
            object: { type: "Identifier", name: "R" },
            property: { type: "Identifier", name: "useLayoutEffect" },
          },
        },
      },
      {
        visit: "CallExpression",
        node: { callee: { type: "Identifier", name: "useInsertionEffect" } },
      },
    ],
  });
  assert.equal(reports.length, 2);
});

test("check-markdown-allowlist.mjs allows CODING_STANDARDS.md, rejects stray md, fails on missing GITHUB_BASE_REF, and checks CLAUDE.md budget", () => {
  const dir = makeTmp("scheff-md-");
  const script = join(
    REPO_ROOT,
    "templates",
    "scripts",
    "check-markdown-allowlist.mjs",
  );
  try {
    initGitRepo(dir);
    writeFileSync(join(dir, "README.md"), "# repo\n");
    execFileSync("git", ["add", "."], { cwd: dir });
    execFileSync("git", ["commit", "-m", "init"], { cwd: dir, stdio: "ignore" });

    writeFileSync(join(dir, "CODING_STANDARDS.md"), "# standards\n");
    mkdirSync(join(dir, ".agents", "skills", "local"), { recursive: true });
    writeFileSync(
      join(dir, ".agents", "skills", "local", "SKILL.md"),
      "---\nname: local\n---\n",
    );
    const ok = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(ok.status, 0, ok.stderr);

    const missingBase = spawnSync(process.execPath, [script], {
      cwd: dir,
      env: { ...process.env, GITHUB_BASE_REF: "nonexistent-branch" },
      encoding: "utf8",
    });
    assert.equal(missingBase.status, 1);

    writeFileSync(join(dir, "NOTES.md"), "stray\n");
    const bad = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /NOTES\.md/);
    rmSync(join(dir, "NOTES.md"));

    writeFileSync(
      join(dir, "CLAUDE.md"),
      Array.from({ length: 125 }, (_, i) => `line ${i}`).join("\n") + "\n",
    );
    const overBudget = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(overBudget.status, 1);
    assert.match(overBudget.stderr, /CLAUDE\.md exceeds line budget/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("check-no-lint-disable.mjs blocks raw and file-wide disables while allowing targeted URL-linked suppressions", () => {
  const dir = makeTmp("scheff-disable-");
  const script = join(
    REPO_ROOT,
    "templates",
    "scripts",
    "check-no-lint-disable.mjs",
  );
  try {
    initGitRepo(dir);
    writeFileSync(
      join(dir, "ok.ts"),
      [
        "// oxlint-disable-next-line typescript/no-explicit-any -- https://github.com/org/repo/issues/1",
        "export const x = 1;",
        "export const w = 2; // oxlint-disable-line typescript/no-explicit-any -- https://github.com/org/repo/issues/2",
        "export const v = 3; /* eslint-disable-line no-console -- https://github.com/org/repo/issues/3 */",
        "",
      ].join("\n"),
    );
    const ok = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(ok.status, 0, ok.stderr);

    writeFileSync(
      join(dir, "chained.ts"),
      "/* oxlint-disable-next-line typescript/no-explicit-any -- https://github.com/org/repo/issues/1*//*eslint-disable*/\nexport const q = 4;\n",
    );
    const chained = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(chained.status, 1);
    assert.match(chained.stderr, /chained\.ts:1/);
    rmSync(join(dir, "chained.ts"));

    writeFileSync(
      join(dir, "filewide.ts"),
      "/* eslint-disable -- https://github.com/org/repo/issues/1 */\nexport const z = 3;\n",
    );
    const filewide = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(filewide.status, 1);
    assert.match(filewide.stderr, /filewide\.ts:1/);
    rmSync(join(dir, "filewide.ts"));

    writeFileSync(join(dir, "bad.ts"), "/* eslint-disable */\nexport const y = 2;\n");
    const bad = spawnSync(process.execPath, [script], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /bad\.ts:1/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("wizard/template.sh refuses unignored .env and preserves single quotes for Node parseEnv", () => {
  const dir = makeTmp("scheff-wiz-");
  const templatePath = join(REPO_ROOT, "skills", "wizard", "template.sh");
  const libOnly = readFileSync(templatePath, "utf8").split("# STAGES")[0];
  const harness = join(dir, "lib.sh");
  writeFileSync(harness, libOnly);

  try {
    initGitRepo(dir);

    const refused = spawnSync(
      "bash",
      [
        "-c",
        `source "${harness}"; ENV_FILE="${dir}/.env"; write_env API_KEY "abc'def"`,
      ],
      { cwd: dir, encoding: "utf8" },
    );
    assert.notEqual(refused.status, 0);
    assert.equal(existsSync(join(dir, ".env")), false);

    writeFileSync(join(dir, ".gitignore"), ".env\n");
    const ok = spawnSync(
      "bash",
      [
        "-c",
        `source "${harness}"; ENV_FILE="${dir}/.env"; write_env API_KEY "abc'def"; write_env OTHER 'plain$val'; printf '%s\\n%s\\n' "$(_existing API_KEY)" "$(_existing OTHER)"`,
      ],
      { cwd: dir, encoding: "utf8" },
    );
    assert.equal(ok.status, 0, ok.stderr);
    const parsed = parseEnv(readFileSync(join(dir, ".env"), "utf8"));
    assert.equal(parsed.API_KEY, "abc'def");
    assert.equal(parsed.OTHER, "plain$val");
    assert.match(ok.stdout, /abc'def/);
    assert.match(ok.stdout, /plain\$val/);
    assert.equal(
      readdirSync(dir).some((f) => f.startsWith(".wizard-env.")),
      false,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
