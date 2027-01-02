# scheff-stack

Personal AI engineering workflow: core operating principles and composable markdown skills—version-controlled in one lightweight repo and symlinked across **Antigravity / T3 Code**, **Claude Code**, and **Codex**.

## What Lives Here

```text
scheff-stack/
├── README.md                    # Boundaries, skill index, quick start
├── install.sh                   # Idempotent symlink installer (--check, --force)
├── scripts/
│   └── review-models.sh         # Toggle review/council defaults (limited <-> multi / revert)
├── global/
│   └── AGENTS.md                # Core operating principles (~26 lines)
└── skills/                      # 14 pure markdown skills (plain-text triggers, zero vendored packs)
    ├── full-stop/               # End-to-end PR shipping without merging (verify -> 2-axis review -> visual proof -> file-pr -> babysit-pr)
    ├── full-send/               # Explicit opt-in unattended shipping through merge
    ├── file-pr/                 # Problem-first PRs, Merge Danger, explanatory proof, secret scrub
    ├── babysit-pr/              # Watch CI & bots, fix verified issues, WIP-on-pushback
    ├── modernize/               # Check base drift (MODERNIZE / REWORK / CLOSE) & rebase
    ├── catch-up/                # Re-enter stale threads: DROP + settle or CONTINUE + 15-sec ELI5
    ├── takeover/                # Finish someone else's PR/branch/thread, preserve credit
    ├── council/                 # 3-model parallel read-only audit or N/10 fix loop
    ├── repo-setup/              # Playground vs. Flagship onboarding (verify, strict Oxlint, CI, docs, MCPs, routines)
    ├── diagnosing-bugs/         # Repro-first root-cause debugging (+ explain-before-fixing mode)
    ├── grilling/                # Design-tree stress-test ending in an outcome spec
    ├── retro/                   # Shift caught mistakes left (with red proof), session retro, or log/sweep repo friction
    ├── writing-for-agents/      # Authoring & pruning skills and AGENTS.md
    └── agent-browser/           # CLI discovery stub for browser verification
```

## Quick Start

```bash
git clone https://github.com/scheffchuk/scheff-stack.git ~/dev/scheff-stack
cd ~/dev/scheff-stack
./install.sh          # Symlink global/AGENTS.md and skills/* into ~/.agents, ~/.codex, ~/.claude, ~/.gemini
./install.sh --check  # Verify symlinks cleanly (read-only)
./scripts/review-models.sh status   # Check active review/council model profile
./scripts/review-models.sh revert   # Revert to multi-provider flagship defaults once multiple subs are active
```

`install.sh` only manages `global/AGENTS.md` and the skills in `skills/`—it leaves any third-party skills installed locally in `~/.agents/skills/` untouched.

## Skills

| Skill | Say | What It Does |
| :--- | :--- | :--- |
| `full-stop` | `"full stop"`, `"ship this PR"` | End-to-end PR shipping without merging: `pnpm verify`, 2-axis review loop, browser proof, `file-pr`, `babysit-pr`. |
| `full-send` | `"full send"` *(explicit only)* | Unattended end-to-end shipping through merge unless forbidden by repo `AGENTS.md` or `SECURITY.md`. |
| `file-pr` | `"file a PR"` | Concise (≤40-line) problem-first PR with Merge Danger, explanatory visual/proof, secret scrub, and model attribution. |
| `babysit-pr` | `"babysit"` | Monitors CI & review bots (`watch_pull_request` in T3 Code, `gh` + inline threads fallback), enforces WIP-on-pushback. |
| `modernize` | `"modernize"` | Checks base drift for conceptual conflicts (`MODERNIZE` / `REWORK` / `CLOSE`) before rebasing. |
| `catch-up` | `"catch up"` | Read-only 15-second ELI5 (`DROP` or `CONTINUE`) for stale threads; cleans up/settles only when approved. |
| `takeover` | `"take over"` | Finishes someone else's PR, branch, or thread while preserving original contributor credit. |
| `council` | `"council"` / `"council 9"` | Parallel 3-model review audit (read-only by default, or loop to target score `N/10`). |
| `repo-setup` | `"set up this repo"` | Configures Playground vs. Flagship repos natively (`pnpm verify`, strict Oxlint, `knip`, blocking CI, 4 living docs, MCPs, nightly/weekly routines). |
| `diagnosing-bugs` | `"debug this"` / `"explain then fix"` | Tight repro-first diagnosis loop with optional explain-before-fixing mode. |
| `grilling` | `"grill me"` | Relentless design-tree interview ending in an outcome spec + acceptance checks. |
| `retro` | `"shift left"`, `"retro"`, `"log friction"`, `"friction sweep"` | Shift a caught mistake left into the earliest failing check (with red proof), run a session retro, or log/sweep repo friction into verified unmerged PRs. |
| `writing-for-agents` | *(editing skills / `AGENTS.md`)* | Discipline for writing and pruning skills and `AGENTS.md`. |
| `agent-browser` | *(UI verification)* | Discovery stub for `agent-browser` CLI verification. |

## Core Operating Boundaries

1. **3-Turn Ceiling (Codebase as Memory):** If a feature thread takes more than 3 human nudges or a mistake repeats, run `retro` and encode a verified deterministic check (type, strict Oxlint rule, path boundary, or test) instead of growing prose.
2. **Two-Tier Rigidity:** Keep Playgrounds fast (local `pnpm verify` + `oxlint --deny-warnings`, skip CI & routines); harden Flagships with blocking CI, `react-doctor`, strict Oxlint boundaries, `knip`, grounded `PRINCIPLES.md`/`DESIGN.md`/`SECURITY.md`/`AGENTS.md`, operational MCPs, and nightly friction + weekly health sweeps.
3. **Skill Freeze (≤25 Global Skills):** Keep global skills lean and high-signal; put stack-specific third-party skills in the repos that need them.
4. **Clean Worktrees & Unattended Janitor Work:** Prune merged worktrees, stop started dev servers, and run maintenance via scheduled routines instead of manual chores.
