---
name: bugkiller
description: Fix a HotelMind bug without a plan - root cause report (code-review), a test that reproduces the bug (qa-dev), the fix (fullstack-dev), validation (qa-dev) and human confirmation. Use when the user reports a bug, error or wrong behavior (`/bugkiller <bug description>`).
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

## Step 2 — Reproduce (`qa-dev`, mode `repro`)

Spawn `qa-dev` with `REPORT`. The test must fail exactly like the bug. Keep
the test files and commands as `REPRO`.

## Step 3 — Fix (`fullstack-dev`)

Spawn `fullstack-dev` with `REPORT` and `REPRO`: smallest fix for the root
cause, `REPRO` Green, no unrelated changes.

## Step 4 — Validation (`qa-dev`, mode `validate`)

Spawn `qa-dev` with `REPRO` and the files changed in Step 3 (it also runs
their existing specs). On failure, send the exact output to `fullstack-dev`
and validate again; at most **2** rounds.

## Step 5 — Human confirmation

Report: root cause (`file:line`), fix, files changed, test results, open
items. Then ask with `AskUserQuestion`: "A correção foi um sucesso?"

- **Yes** → ask "Would you like me to create a commit for these changes?" and
  commit only on explicit approval (type `fix`, per `CLAUDE.md`).
- **No** → ask what is still wrong and resume from Step 1 with that input.
