# scheff-stack

Personal AI engineering workflow: core operating principles and composable markdown skills—version-controlled in one lightweight repo and symlinked across **Antigravity / T3 Code**, **Claude Code**, and **Codex**.

## What Lives Here

```text
scheff-stack/
├── README.md                    # Boundaries, skill index, quick start
├── install.sh                   # Idempotent symlink installer (--check, --force)
├── global/
│   └── AGENTS.md                # Core operating principles (~25 lines)
└── skills/                      # 14 lightweight markdown skills (zero vendored packs)
    ├── ship-pr/                 # Full-stop PR chain (verify -> 2-axis review -> visual proof -> file -> babysit)
    ├── full-send/               # Explicit opt-in unattended merge (user-only)
    ├── file-pr/                 # Problem-first PRs, Merge Danger, explanatory proof, secret scrub
    ├── babysit-pr/              # Watch CI & bots, fix verified issues, WIP-on-pushback
    ├── modernize/               # Check base drift (MODERNIZE / REWORK / CLOSE) & rebase
    ├── catch-up/                # Re-enter stale threads: DROP + settle or CONTINUE + 15-sec ELI5
    ├── takeover/                # Finish someone else's PR/branch/thread, preserve credit
    ├── council/                 # 3-provider parallel read-only audit or N/10 fix loop
    ├── repo-setup/              # Playground vs. Flagship onboarding (verify, strict Oxlint, CI, docs, routines)
    ├── diagnosing-bugs/         # Repro-first root-cause debugging (+ explain-before-fixing mode)
    ├── grilling/                # Design-tree stress-test interview
    ├── retro/                   # Turn repeat mistakes into deterministic checks or sharper skills
    ├── writing-for-agents/      # Authoring & pruning skills and AGENTS.md
    └── agent-browser/           # CLI discovery stub for browser verification
```

## Quick Start

```bash
git clone https://github.com/scheffchuk/scheff-stack.git ~/dev/scheff-stack
cd ~/dev/scheff-stack
./install.sh          # Symlink global/AGENTS.md and skills/* into ~/.agents, ~/.codex, ~/.claude, ~/.gemini
./install.sh --check  # Verify symlinks cleanly (read-only)
```

`install.sh` only manages `global/AGENTS.md` and the skills in `skills/`—it leaves any third-party skills installed locally in `~/.agents/skills/` untouched.

## Skills

| Skill | Invocation | What It Does |
| :--- | :--- | :--- |
| `ship-pr` | Auto / `"ship this PR"` | End-to-end full-stop shipping: `pnpm verify`, 2-axis review loop, browser proof, `file-pr`, `babysit-pr` (never merges). |
| `full-send` | User-only (`"full send"`) | Unattended end-to-end shipping through merge when permitted by repo `AGENTS.md`. |
| `file-pr` | Auto / `"file a PR"` | Concise problem-first PR with Merge Danger, explanatory visual/proof, secret scrub, and model attribution. |
| `babysit-pr` | Auto / `"babysit"` | Monitors CI & review bots (`watch_pull_request` in T3 Code, `gh` fallback), enforces WIP-on-pushback. |
| `modernize` | Auto / `"modernize"` | Checks base drift for conceptual conflicts (`MODERNIZE` / `REWORK` / `CLOSE`) before rebasing. |
| `catch-up` | User-only (`/catch-up`) | Read-only 15-second ELI5 (`DROP` or `CONTINUE`) for stale threads; cleans up/settles only when approved. |
| `takeover` | User-only (`/takeover`) | Finishes someone else's PR, branch, or thread while preserving original contributor credit. |
| `council` | User-only (`/council`) | Parallel 3-provider review audit (read-only by default, or loop to target score `N/10`). |
| `repo-setup` | User-only (`/repo-setup`) | Configures Playground vs. Flagship repos natively (`pnpm verify`, strict Oxlint, blocking CI, docs, MCPs, weekly sweep). |
| `diagnosing-bugs` | Auto / `"debug this"` | Tight repro-first diagnosis loop with optional explain-before-fixing mode. |
| `grilling` | Auto / `"grill me"` | Relentless design-tree interview to resolve requirements before coding. |
| `retro` | User-only (`/retro`) | Session retrospective pushing repeat issues down to deterministic checks or tighter skills. |
| `writing-for-agents` | Auto / skill edits | Discipline for writing and pruning skills and `AGENTS.md`. |
| `agent-browser` | Auto / UI checks | Discovery stub for `agent-browser` CLI verification. |

## Core Operating Boundaries

1. **3-Turn Ceiling (Codebase as Memory):** If a feature thread takes more than 3 human nudges or a mistake repeats, run `/retro` and encode a deterministic check (type, strict Oxlint rule, path boundary, or test) instead of growing prose.
2. **Two-Tier Rigidity:** Keep Playgrounds fast (local `pnpm verify` + `oxlint --deny-warnings`, skip CI & routines); harden Flagships with blocking CI, `react-doctor`, strict Oxlint boundaries, grounded `PRINCIPLES.md`/`SECURITY.md`/`AGENTS.md`, and a single weekly health sweep.
3. **Skill Freeze (≤25 Global Skills):** Keep global skills lean and high-signal; put stack-specific third-party skills in the repos that need them.
4. **Clean Worktrees & Unattended Janitor Work:** Prune merged worktrees, and run maintenance via weekly routines instead of manual chores.
