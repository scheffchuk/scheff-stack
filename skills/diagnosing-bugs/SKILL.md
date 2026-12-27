---
name: diagnosing-bugs
description: Tight repro-first diagnosis loop for bugs and perf regressions, with explain-before-fixing mode. Trigger on "diagnose", "debug this", "explain then fix", or reports of broken/failing/slow behavior.
---

# Diagnosing Bugs

Skip phases only when explicitly justified.

**Explain-before-fixing mode:** If the user asks you to explain the cause before changing code (e.g., `"explain then fix"`), stop after Phase 4 with plain-English evidence, a short diagram of what the code believes vs. what the user sees, exact `file:line` pointers, and ranked fix options—wait for `"go"` before editing.

## Redact

Before showing any command, output, or captured artifact, replace every secret/token/auth header with `<REDACTED>` and quote only the lines carrying the signal. Build loops against env vars rather than inline credentials.

## Phase 1: Build a Tight Feedback Loop

Do not read code to build theories before a **tight, red-capable** one-command loop exists—jumping straight to hypotheses is the failure mode this skill prevents.

1. First pull real error traces/logs from any configured observability MCPs (Sentry, Vercel/Convex logs) before asking the human for dumps.
2. Construct the fastest deterministic repro at the real seam: failing test, HTTP/curl script, CLI fixture, headless browser (`agent-browser` / Playwright), replayed trace, throwaway harness, fuzz/property loop, `git bisect run`, or differential run (use a structured human-in-the-loop prompt only as a last resort).
3. Tighten it: fast (seconds, not minutes), deterministic (pin time/RNG/network; for flakes, loop/stress until reproduction rate is ≥50%), and sharp (asserts the **user's exact symptom**, not "didn't crash").
4. If you genuinely cannot build a loop, stop, list what you tried, and ask the user for environment access, a redacted artifact (HAR/log/recording), or permission to add temporary instrumentation.

**Done when:** You have run **one command** at least once (output shown, redacted) that goes red on the exact reported symptom.

## Phase 2: Reproduce & Minimise

1. Confirm the loop reproduces the **user's** exact failure mode (not a nearby error) reliably across runs and capture the exact symptom/timing.
2. Shrink inputs, callers, config, and steps one cut at a time, re-running after each cut until **every remaining element is load-bearing** (removing any one makes it pass).

## Phase 3: Hypothesise

Generate **3–5 ranked, falsifiable hypotheses** before testing any of them:
> "If `<X>` is the cause, then `<changing Y>` will make the bug disappear / `<changing Z>` will make it worse."

Discard untestable vibes. Share the ranked list before probing (don't block if the user is AFK).

## Phase 4: Instrument

Probe one variable at a time mapping directly to Phase 3 predictions:
1. Prefer debugger/REPL inspection over logs; when logging, place targeted logs at hypothesis boundaries tagged with a unique prefix (e.g., `[DEBUG-a4f2]`) so cleanup is a single grep.
2. **Perf regressions:** Establish a baseline measurement (timing harness, profiler, query plan) and bisect—measure first, fix second.
3. **Attack the premise (2-strike breaker):** If 2+ fixes sharing one assumption fail the same check, stop patching, write the premise down, and test it directly.

## Phase 5: Fix & Regression Test

Write the regression test **before the fix** when a real seam exists (one exercising the actual caller chain—if no real seam exists, call out that architectural gap explicitly):
1. Turn the minimised repro into a failing test at that seam and watch it fail (`diff` against pristine if you mutated code/fixtures to prove the failure is real).
2. Apply the fix and watch the test pass.
3. Re-run the un-minimised Phase 1 loop against the original scenario.

## Phase 6: Cleanup

Verify before declaring done:
- Original Phase 1 repro passes; regression test passes (or missing seam is noted).
- Zero `[DEBUG-...]` instrumentation left (`grep` the prefix) and throwaway scripts/dev servers removed.
- Commit/PR message states the winning hypothesis so future debuggers learn.
