---
name: quality-gates
description: Run HavaTakip's automated quality checks (lint, typecheck, unit tests, optionally expo-doctor) and produce a Markdown evidence report with real exit codes and the commit they ran on. Use before declaring any code change done, at SDLC gates G3/G4/G8, or when asked to "run the checks".
argument-hint: "[--out <file>] [--only lint,typecheck,test] [--doctor]"
---

# Quality gates

Run from the repository root:

```bash
node --no-warnings .claude/skills/quality-gates/scripts/run-gates.ts $ARGUMENTS
```

- Runs `npm run lint`, `npm run typecheck` and `npm test` (and `npx expo-doctor` with `--doctor`), each to the end, even if an earlier one fails.
- Prints a report: commit and branch, the uncommitted files the run included, a table with each check's real exit code, time and summary (`58 tests: 58 pass, 0 fail`), the overall PASS/FAIL, and the last 40 output lines of each failing check.
- `--out docs/sdlc/tasks/<id>/checks.md` also saves the report there; the task record cites that file.
- Exit code 0 only if every check that ran passed.

## Reading the result
- **PASS** means these three checks passed on the commit plus the uncommitted files listed. It says nothing about device behavior; manual checks stay open.
- **FAIL**: fix what the change broke. If the same failure is in the task's baseline run (task.md), it existed before: report it with that evidence, never hide it.
- Lint warnings do not fail the run but should be fixed when the change introduced them.
- `expo-doctor` needs the network. If it cannot run, report "not run: no network", never PASS.

Quote the report as produced. Never write or edit a report by hand, and never claim a check passed without this output.
