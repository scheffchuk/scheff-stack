# scheff-stack

Personal AI engineering workflow dotfiles: global agent operating rules, chained skills, deterministic Oxlint guardrails, blocking CI templates, and autonomous routine playbooks—version-controlled in one place and symlinked across **Antigravity / T3 Code**, **Claude Code**, and **Codex**.

## What Lives Here

```text
scheff-stack/
├── install.sh                               # Idempotent symlink installer (--check to verify)
├── global/
│   └── AGENTS.md                            # Global operating rules (~/.agents, ~/.codex, ~/.claude, ~/.gemini)
├── skills/                                  # All 44 global skills (PR/thread lifecycle, autonomous-repo-setup, UI/design, Vercel)
├── templates/
│   ├── github/
│   │   ├── ci-nextjs.yml                    # Blocking pnpm verify CI for Next.js (+ Convex placeholder)
│   │   ├── ci-vite.yml                      # Blocking pnpm verify CI for Vite / TanStack Start
│   │   └── react-doctor.yml                 # Blocking (error) React Doctor workflow
│   ├── oxlint/
│   │   └── guardrails.mjs                   # Zero-dep Oxlint JS plugin (URL-only comments, hot-path, env, useEffect)
│   ├── scripts/
│   │   └── check-markdown-allowlist.mjs     # Blocks unsolicited .md files & enforces AGENTS.md line budget
│   ├── oxlintrc.nextjs.json                 # Strict zero-warning Oxlint config + path boundaries (Next.js)
│   ├── oxlintrc.vite.json                   # Strict zero-warning Oxlint config + path boundaries (Vite / TanStack Start)
│   └── docs/
│       ├── PRINCIPLES.template.md           # Product principles & anti-references template
│       └── SECURITY.template.md             # Trust boundaries (path + lint enforced) & threat-model template
└── routines/
    └── weekly-routines.md                   # Staggered weekly + monthly doc/skill rot T3 routine prompts
```

## Quick Start (Local Machine or New Cloud VPS)

```bash
git clone https://github.com/scheffchuk/scheff-stack.git ~/dev/scheff-stack
cd ~/dev/scheff-stack
./install.sh          # Symlink global/AGENTS.md and all skills/* into ~/.agents, ~/.codex, ~/.claude, ~/.gemini
./install.sh --check  # Verify all symlinks point cleanly into this repo
```

## Core Operating Boundaries

1. **2+1 Project Cap:** At most 2 active flagship repos + 1 playground pinned in T3 Code; archive everything else.
2. **Codebase as Memory (3-Turn Ceiling):** If a feature thread takes more than 3 human nudges or a failure repeats, run `/retro` and encode the fix deterministically (type, lint rule, path boundary, or test) instead of appending prose to `AGENTS.md`.
3. **Two-Tier Rigidity (Playground vs. Flagship):** Keep Playgrounds loose (local `pnpm verify`, skip GitHub Actions CI & routines); harden Flagships with blocking CI, blocking `react-doctor`, `oxlint --deny-warnings`, URL-only code comments, path-enforced boundaries, markdown allowlist checks, and monthly doc/skill rot sweeps.
4. **Ship via `ship-pr` (Full Stop) or `full-send`:** Non-trivial PRs run deterministic verify + markdown allowlist → two-axis fresh-context adversarial review loop (`Standards` + `Spec` to 0 blocking with diff-growth circuit breaker & temp-proof vs. permanent-test bar) → `agent-browser` visual proof → `file-pr` (problem-first summary + Merge Danger + secret scrub) → `babysit-pr` (event-driven CI/bot watching + WIP-on-pushback) ready for 1-click human merge. Use explicit `full-send` only when unattended merge is desired and allowed by repo rules.
5. **Composable PR & Thread Lifecycle:** Use `file-pr`, `leaving-pr-comments`, `babysit-pr` (+ `scripts/pr-wait`), `modernize`, `catch-up`, `takeover`, and `council` standalone or composed from `ship-pr` / `full-send`.
6. **Bootstrap via `autonomous-repo-setup`:** Open any new or promoted repo and run `autonomous-repo-setup` in `playground` or `flagship` mode.
