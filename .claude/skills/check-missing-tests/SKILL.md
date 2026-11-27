---
name: check-missing-tests
description: Check which HotelMind source files (api, web, admin) lack tests and hand the approved ones to the qa-dev agent. Use when asked to verify test coverage gaps, find untested files, or "check missing tests".
---

# Check missing tests

Optional arguments: a package (`api`, `web`, `admin`) to restrict the scan, and
`--orphans` to also list specs outside the tested scope (removal candidates;
never delete them without the user's approval). Default: all packages, gaps
only.

## Steps

1. Run once: `python3 .claude/scripts/find_test_gaps.py [api|web|admin ...]
   [--orphans]`. It is deterministic and already applies the project's test
   scope rules; do not scan files yourself.
2. Show the user per-package counts and the untested files, with a one-line
   hint of what to cover for each. If nothing is missing, say so and stop.
3. Ask which packages/files QA should cover (default: all listed). Do not
   proceed without an answer.
4. Spawn `qa-dev` in mode `gaps` with the approved list (path, kind, hint).
   Independent packages may go to separate `qa-dev` runs in parallel.
5. Summarize its report: files created, results, anything left untested. Ask
   "Would you like me to create a commit for these changes?" and commit only on
   explicit approval.
