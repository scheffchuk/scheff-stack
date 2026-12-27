# scheff-stack

Personal AI engineering workflow dotfiles: global agent operating rules, chained skills, blocking CI templates, and weekly routine playbooks—version-controlled in one place and symlinked across **Antigravity / T3 Code**, **Claude Code**, and **Codex**.

## What Lives Here

```text
scheff-stack/
├── install.sh                       # Idempotent symlink installer (--check to verify)
├── global/
│   └── AGENTS.md                    # Global operating rules (~/.agents, ~/.codex, ~/.claude, ~/.gemini)
├── skills/
│   ├── autonomous-repo-setup/       # 6-step repo onboarding (pnpm verify, CI, docs, MCPs, routines)
│   └── ship-pr/                     # 4-gate PR chain (verify -> adversarial review loop -> visual proof -> PR)
├── templates/
│   ├── github/
│   │   ├── ci-nextjs.yml            # Blocking pnpm verify CI for Next.js (+ Convex placeholder)
│   │   ├── ci-vite.yml              # Blocking pnpm verify CI for Vite / TanStack Start
│   │   └── react-doctor.yml         # Blocking (error) React Doctor workflow
│   ├── oxlintrc.nextjs.json         # Standard Oxlint config for Next.js + Convex + shadcn
│   └── docs/
│       ├── PRINCIPLES.template.md   # Product principles & anti-references template
│       └── SECURITY.template.md     # Trust boundaries & threat-model template
└── routines/
    └── weekly-routines.md           # Staggered weekly T3 routine prompts & cadence
```

## Quick Start (Local Machine or New Cloud VPS)

```bash
./install.sh          # Symlink global/AGENTS.md and skills/* into ~/.agents, ~/.codex, ~/.claude, ~/.gemini
./install.sh --check  # Verify all symlinks point cleanly into this repo
```

`install.sh` only manages `AGENTS.md` and the custom skills inside `skills/`—it leaves all third-party skills in `~/.agents/skills/` untouched.

## Core Operating Boundaries

1. **2+1 Project Cap:** At most 2 active flagship repos + 1 playground pinned in T3 Code; archive everything else.
2. **3-Turn Ceiling:** If a feature thread takes more than 3 human nudges, fix the missing verification harness or doc instead of prompting the bug.
3. **Verify Before Done:** Every active repo has a canonical `pnpm verify` + blocking CI + blocking `react-doctor`.
4. **Ship via `ship-pr`:** Non-trivial PRs run deterministic verify → fresh-context adversarial review loop (0 blocking, max 3 rounds) → `agent-browser` visual proof → executive PR summary for 1-click human merge.
5. **Bootstrap via `autonomous-repo-setup`:** Open any new or un-archived repo and run `autonomous-repo-setup` to apply the full stack in one pass.
