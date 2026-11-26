---
name: refactor
description: Behavior-preserving refactor in HotelMind - review (code-review), plan in .plans/ (software-engineer), tests that lock current behavior (qa-dev), refactor (fullstack-dev), validation (qa-dev) and human confirmation. Use when the user wants to restructure, clean up or realign code with the project rules (`/refactor <target and goal>`).
argument-hint: "What to refactor and why (file, folder, domain or rule to align with)"
user-invocable: true
---

# Refactor

Request:

```text
$ARGUMENTS
```

If empty, ask what to refactor and stop. Reply in the user's language.
Subagents cannot spawn subagents, so **you** run each step and pass each agent
only what it needs: the plan **path** (never its content) and the previous
agent's report. Never commit without approval.

A refactor **does not change observable behavior**, contracts or the schema.
If the request needs a new feature, use `/feature`; if it is a bug fix, use
`/bugkiller`. Tell the user and stop.

## Step 1 — Review (`code-review`, mode `refactor`)

Spawn `code-review` with the request. Keep its report as `REPORT`.

## Step 2 — Plan (`software-engineer`)

Spawn `software-engineer` with the request, `REPORT` and `skill: refactor`.
Keep `PLAN` (path). On `NEEDS_HUMAN`, ask the questions with
`AskUserQuestion` and resume it with `SendMessage`.

## Step 3 — Lock behavior (`qa-dev`, mode `lock`)

Spawn `qa-dev` with `PLAN` and its task ids. It runs the existing specs in
scope and adds characterization tests (incl. tenancy) for uncovered behavior;
everything Green on the current code. Keep the test files, commands and any
`FALHA PRÉ-EXISTENTE` as `LOCK`.

## Step 4 — Refactor (`fullstack-dev`)

Spawn `fullstack-dev` with `PLAN`, its task ids and `LOCK`: small steps,
`LOCK` Green after each one, tests untouched except imports/paths of moved
files. If tasks stay open, re-spawn it once with the failures.

## Step 5 — Validation (`qa-dev`, mode `validate`)

Spawn `qa-dev` with `PLAN` and `LOCK`. On failure, send the exact output to
`fullstack-dev` and validate again; at most **2** rounds. Set `Status:
aguardando confirmação` in the plan.

## Step 6 — Human confirmation

Report: what was refactored, files per package, `LOCK` results before and
after, pre-existing failures, open items. Then ask with `AskUserQuestion`: "A
entrega foi um sucesso?"

- **Yes** → delete `PLAN` (never `.plans/plan_example.md`), then ask "Would
  you like me to create a commit for these changes?" and commit only on
  explicit approval (type `refactor`, per `CLAUDE.md`).
- **No** → keep the plan, ask what is wrong and resume from the right step.
