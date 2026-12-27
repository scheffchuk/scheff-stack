---
name: leaving-pr-comments
description: Format agent-authored GitHub PR comments, inline review replies, and thread-dismissal explanations with attribution, direct style, and secret scrubbing. Use whenever posting comments on GitHub.
---

# Leaving PR Comments

Prefix every agent-authored comment left on the user's behalf with this exact GitHub note callout:

```md
> [!NOTE]
> 🤖 **<model> responding on behalf of <user>**

Actual comment starts here.
```

## Attribution & Scope

- Use the human-readable name of the model that wrote the comment (from harness, runtime info, or model catalog) and the user's name or GitHub login. Treat harness-reported models as public by default; never replace or omit a known model name because it is unfamiliar. Use the harness name alone only when no model name is exposed.
- Keep attribution inside the note callout and the reply outside it. Start the context line with `🤖`. Do not add horizontal rules, Setext underlines, headings, signature footers, or a second attribution.
- Apply this format to top-level PR comments, inline review comments, replies to bots or reviewers, and written explanations posted before resolving or dismissing feedback.
- Skip this format for PR descriptions, commit messages, or text the user explicitly asked to post verbatim without attribution.

## Style & Safety

- **Secret & PII scrub:** Check the entire comment, quoted text, and attachments for secrets or private details before posting.
- **Direct style:** Lead with the conclusion; cite exact code, behavior, check, or reproduction; distinguish verified facts from judgment; skip filler, canned thanks, and status narration.
- **Verify delivery:** Preview Markdown quoting and blank lines before posting. Confirm GitHub returned the comment or review URL. Resolve a review thread **only** after its reply posted successfully.
