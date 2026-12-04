---
name: feature
description: Build a new HotelMind feature end to end - context (code-preview), plan in .plans/ (software-engineer), implementation (fullstack-dev) and human confirmation. Use when the user describes a new feature or use case (`/feature <use case>`).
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
except in Step 3 and Step 5.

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

## Step 4 — Implementation (`fullstack-dev`)

Spawn `fullstack-dev` with `PLAN` and its task ids. If it leaves tasks open or
typecheck, Biome or build failing because of the change, re-spawn it once with
the failures, then report what is still failing. Set `Status: aguardando
confirmação` in the plan.

## Step 5 — Human confirmation

Report: plan path, scope, decisions assumed, files per package, verification
results, open items (with exact output). Then ask with `AskUserQuestion`: "A
entrega foi um sucesso?"

- **Yes** → delete `PLAN` (never `.plans/plan_example.md`), then ask "Would
  you like me to create a commit for these changes?" and commit only on
  explicit approval (Conventional Commits, per `CLAUDE.md`).
- **No** → keep the plan, ask what is wrong and resume from the right step
  (plan gap → Step 2 via `SendMessage`; bug → Step 4).
