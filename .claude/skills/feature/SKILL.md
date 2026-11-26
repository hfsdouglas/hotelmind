---
name: feature
description: Build a new HotelMind feature end to end - context (code-preview), plan in .plans/ (software-engineer), failing tests (qa-dev), implementation (fullstack-dev), validation (qa-dev) and human confirmation. Use when the user describes a new feature or use case (`/feature <use case>`).
argument-hint: "Describe the use case / feature"
user-invocable: true
---

# Feature

Use case:

```text
$ARGUMENTS
```

If empty, ask the user for the use case and stop. Reply in the user's
language. Subagents cannot spawn subagents, so **you** run each step and pass
each agent only what it needs: the plan **path** (never its content) and the
previous agent's report. Never commit without approval. Ask the user nothing
except in Step 3 and Step 7.

## Step 1 — Context (`code-preview`)

Spawn `code-preview` with the use case verbatim. Keep its brief as `CONTEXT`.

## Step 2 — Plan (`software-engineer`)

Spawn `software-engineer` with the use case, `CONTEXT` and `skill: feature`.
Keep `PLAN` (path) from its report. `STATUS: READY` → Step 4;
`NEEDS_HUMAN` → Step 3.

## Step 3 — Clarification

Ask the returned questions with `AskUserQuestion` (up to 4 per batch,
recommended option first). Resume the same agent with `SendMessage` (answers
verbatim; finish the plan). If it blocks again, repeat once.

## Step 4 — Failing tests (`qa-dev`, mode `red`)

Spawn `qa-dev` with `PLAN` and its task ids. Tests must exist and be Red for
the right reason. If it reports a plan gap that blocks testing, send the gap to
`software-engineer` once, then re-run this step.

## Step 5 — Implementation (`fullstack-dev`)

Spawn `fullstack-dev` with `PLAN`, its task ids and the QA report (test files
and commands). If it leaves tasks open or tests failing, re-spawn it once with
the failures.

## Step 6 — Validation (`qa-dev`, mode `validate`)

Spawn `qa-dev` with `PLAN` and the test files from Step 4 plus the files
changed in Step 5. On failure, send the exact output to `fullstack-dev` and
validate again; at most **2** rounds, then report what is still failing.
Set `Status: aguardando confirmação` in the plan.

## Step 7 — Human confirmation

Report: plan path, scope, decisions assumed, files per package, test results,
open items (with exact output). Then ask with `AskUserQuestion`: "A entrega
foi um sucesso?"

- **Yes** → delete `PLAN` (never `.plans/plan_example.md`), then ask "Would
  you like me to create a commit for these changes?" and commit only on
  explicit approval (Conventional Commits, per `CLAUDE.md`).
- **No** → keep the plan, ask what is wrong and resume from the right step
  (plan gap → Step 2 via `SendMessage`; bug → Step 5).
