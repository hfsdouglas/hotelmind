---
name: bugkiller
description: Fix a HotelMind bug without a plan - root cause report (code-review), the fix (fullstack-dev) and human confirmation. Use when the user reports a bug, error or wrong behavior (`/bugkiller <bug description>`).
argument-hint: "Describe the bug: where, what happens, what was expected"
user-invocable: true
---

# Bugkiller

Bug report:

```text
$ARGUMENTS
```

If empty, ask the user to describe the bug and stop. Reply in the user's
language. Subagents cannot spawn subagents, so **you** run each step. **No
plan is created**: the `code-review` report is the guide. Never commit
without approval.

## Step 1 — Root cause (`code-review`, mode `bugkiller`)

Spawn `code-review` with the bug report verbatim. Keep its report as
`REPORT`. If it cannot locate the cause, ask the user the minimum needed
(steps, screen, data) and run it once more. If the fix needs a new feature or
a redesign, tell the user to use `/feature` or `/refactor` and stop.

## Step 2 — Fix (`fullstack-dev`)

Spawn `fullstack-dev` with `REPORT`: smallest fix for the root cause, no
unrelated changes. If typecheck, Biome or build fail because of the change,
re-spawn it once with the exact output.

## Step 3 — Human confirmation

Report: root cause (`file:line`), fix, files changed, verification results,
manual steps to confirm the fix, open items. Then ask with `AskUserQuestion`:
"A correção foi um sucesso?"

- **Yes** → ask "Would you like me to create a commit for these changes?" and
  commit only on explicit approval (type `fix`, per `CLAUDE.md`).
- **No** → ask what is still wrong and resume from Step 1 with that input.
