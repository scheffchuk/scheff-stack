# Friction Log

Record repo slowdowns as GitHub issues so the nightly sweep resolves them later. Keep the working tree read-only.

## Qualification

Qualify slowdowns caused by repo tests, scripts, tooling, or docs that cost **≥1 retry, workaround, or wasted turn** (excluding normal task complexity or transient external outages). Rank by observed cost and select **at most 2** items. When zero items qualify, report `Friction: none` and stop.

## Steps

1. **Dedupe first:** List open friction issues (`gh issue list --state open --label agent-friction --limit 50 --json number,title,labels`).
2. **Append or file** each qualifying item (0–2):
   - **Existing match:** Post one concise comment (following `global/AGENTS.md` attribution and secret/PII scrubbing) with your repro and observed cost so comment count tracks frequency.
   - **New issue:** Open an issue labeled `agent-friction` (`gh issue create --label agent-friction ...`) with a plain problem-first title, scrubbed of secrets, tokens, and local/private paths, containing:
     - **Symptom:** What broke or slowed the task down.
     - **Repro:** Exact command, route, or file path.
     - **Cost:** Retries, wasted turns, or minutes lost.
     - **Candidate rung:** Suggested Fix Ladder rung (`type`, `lint`, `test`, `script`, or `doc`).
3. Leave all repo files untouched.

**Done when:** Working tree matches its pre-log `git status`, every qualifying item (0–2) is filed or appended, and one summary line lists the issue URL(s) (or `Friction: none`).
