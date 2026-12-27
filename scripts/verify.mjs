#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MAX_MODEL_INVOKED_DESC_CHARS = 5000;
const DEAD_SKILL_REF_RE =
  /(?:\/|\buse\s+|\bskills\s+add\s+|that's\s+`?)(?:ui-research|animate-expo|write-swift|visual-edit)\b/i;

function run(cmd, args, opts = {}) {
  execFileSync(cmd, args, {
    cwd: REPO_ROOT,
    stdio: "inherit",
    ...opts,
  });
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const lines = match[1].split(/\r?\n/);
  const fields = {};
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const m = line.match(/^([A-Za-z0-9_-]+):[ \t]*(.*)$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    if (val === "" || /^[|>][-+]?$/.test(val)) {
      const folded = val.startsWith(">") || val === "";
      const chunks = [];
      while (i + 1 < lines.length && /^[ \t]+/.test(lines[i + 1])) {
        i += 1;
        chunks.push(lines[i].trim());
      }
      val = chunks.join(folded ? " " : "\n");
    } else {
      val = val.replace(/^["']|["']$/g, "");
    }
    fields[key] = val;
  }
  return {
    name: fields.name || null,
    description: fields.description || null,
    disableModelInvocation: fields["disable-model-invocation"] === "true",
  };
}

function checkShellScripts() {
  const scripts = [
    "install.sh",
    "skills/wizard/template.sh",
    "skills/diagnosing-bugs/scripts/hitl-loop.template.sh",
  ];
  for (const rel of scripts) {
    run("bash", ["-n", rel]);
  }
  for (const exe of ["install.sh", "skills/babysit-pr/scripts/pr-wait"]) {
    const mode = statSync(join(REPO_ROOT, exe)).mode;
    if ((mode & 0o111) === 0) {
      throw new Error(`${exe} is not executable`);
    }
  }
  console.log("OK   shell syntax and executable bits");
}

function checkNodeAndPythonSyntax() {
  const nodeFiles = [
    "scripts/verify.mjs",
    "templates/oxlint/guardrails.mjs",
    "templates/scripts/check-markdown-allowlist.mjs",
    "templates/scripts/check-no-lint-disable.mjs",
  ];
  for (const rel of nodeFiles) {
    run(process.execPath, ["--check", rel]);
  }
  run("python3", [
    "-B",
    "-c",
    "import ast, pathlib; ast.parse(pathlib.Path('skills/babysit-pr/scripts/pr-wait').read_text(encoding='utf-8'), filename='pr-wait')",
  ]);
  console.log("OK   node and python syntax");
}

function checkJsonAndWorkflows() {
  for (const rel of [
    "templates/oxlintrc.nextjs.json",
    "templates/oxlintrc.vite.json",
  ]) {
    const parsed = JSON.parse(readFileSync(join(REPO_ROOT, rel), "utf8"));
    if (!parsed.rules || !Array.isArray(parsed.overrides)) {
      throw new Error(`Invalid oxlint config shape in ${rel}`);
    }
    if (
      JSON.stringify(parsed).includes('"eslint/no-restricted-imports"')
    ) {
      throw new Error(
        `${rel} uses legacy key eslint/no-restricted-imports instead of no-restricted-imports`,
      );
    }
  }

  const workflows = [
    "templates/github/ci-nextjs.yml",
    "templates/github/ci-vite.yml",
    "templates/github/react-doctor.yml",
    ".github/workflows/ci.yml",
  ];
  for (const rel of workflows) {
    const content = readFileSync(join(REPO_ROOT, rel), "utf8");
    const usesMatches = [...content.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)];
    if (usesMatches.length === 0) {
      throw new Error(`No uses: directives found in ${rel}`);
    }
    for (const m of usesMatches) {
      const ref = m[1];
      if (!/@[0-9a-f]{40}$/.test(ref)) {
        throw new Error(`Unpinned GitHub Action in ${rel}: ${ref}`);
      }
    }
    if (!/^permissions:/m.test(content)) {
      throw new Error(`Missing permissions block in ${rel}`);
    }
    if (!/timeout-minutes:/m.test(content)) {
      throw new Error(`Missing timeout-minutes in ${rel}`);
    }
  }
  console.log("OK   JSON configs and SHA-pinned GitHub workflows");
}

function checkSkillsInventory() {
  const skillsDir = join(REPO_ROOT, "skills");
  const entries = readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  let modelInvokedCount = 0;
  let modelInvokedDescChars = 0;
  const errors = [];

  for (const name of entries) {
    const skillMd = join(skillsDir, name, "SKILL.md");
    if (!existsSync(skillMd)) {
      errors.push(`skills/${name} missing SKILL.md`);
      continue;
    }
    const content = readFileSync(skillMd, "utf8");
    const fm = parseFrontmatter(content);
    if (!fm || !fm.name || !fm.description) {
      errors.push(`skills/${name}/SKILL.md has invalid frontmatter`);
      continue;
    }
    if (fm.name !== name) {
      errors.push(`skills/${name}/SKILL.md name "${fm.name}" !== "${name}"`);
    }
    if (!fm.disableModelInvocation) {
      modelInvokedCount += 1;
      modelInvokedDescChars += fm.description.length;
    } else {
      const openaiYaml = join(skillsDir, name, "agents", "openai.yaml");
      if (existsSync(openaiYaml)) {
        const yamlContent = readFileSync(openaiYaml, "utf8");
        if (!/allow_implicit_invocation:\s*false/.test(yamlContent)) {
          errors.push(
            `skills/${name}/agents/openai.yaml must set allow_implicit_invocation: false to match disable-model-invocation: true`,
          );
        }
      }
    }

    const linkRe = /\[[^\]]+\]\(([^)#\s]+)\)/g;
    for (const m of content.matchAll(linkRe)) {
      const target = m[1];
      if (/^(?:https?:|mailto:|t3-thread:|file:)/i.test(target)) continue;
      if (target.startsWith("/") || target.includes("<") || target.includes("$"))
        continue;
      const resolved = resolve(join(skillsDir, name), target);
      if (!existsSync(resolved)) {
        errors.push(`skills/${name}/SKILL.md broken relative link: ${target}`);
      }
    }

    const deadMatch = content.match(DEAD_SKILL_REF_RE);
    if (deadMatch) {
      errors.push(
        `skills/${name}/SKILL.md references removed/uninstalled skill (${deadMatch[0]})`,
      );
    }
  }

  const fullSendMd = readFileSync(
    join(skillsDir, "full-send", "SKILL.md"),
    "utf8",
  );
  const fullSendFm = parseFrontmatter(fullSendMd);
  if (!fullSendFm?.disableModelInvocation) {
    errors.push("skills/full-send/SKILL.md must set disable-model-invocation: true");
  }
  const fullSendYaml = readFileSync(
    join(skillsDir, "full-send", "agents", "openai.yaml"),
    "utf8",
  );
  if (!/allow_implicit_invocation:\s*false/.test(fullSendYaml)) {
    errors.push(
      "skills/full-send/agents/openai.yaml must set allow_implicit_invocation: false",
    );
  }

  if (modelInvokedDescChars > MAX_MODEL_INVOKED_DESC_CHARS) {
    errors.push(
      `Always-loaded skill descriptions total ${modelInvokedDescChars} chars (budget ${MAX_MODEL_INVOKED_DESC_CHARS})`,
    );
  }

  if (errors.length > 0) {
    throw new Error(`Skill checks failed:\n  - ${errors.join("\n  - ")}`);
  }

  console.log(
    `OK   ${entries.length} skills verified (${modelInvokedCount} model-invoked, ${modelInvokedDescChars}/${MAX_MODEL_INVOKED_DESC_CHARS} description chars)`,
  );
}

function runTests() {
  run(process.execPath, ["--test", "tests/stack.test.mjs"]);
  run("python3", ["-B", "-m", "unittest", "-v", "tests/test_pr_wait.py"]);
}

checkShellScripts();
checkNodeAndPythonSyntax();
checkJsonAndWorkflows();
checkSkillsInventory();
runTests();
console.log("ALL VERIFY CHECKS PASSED");
