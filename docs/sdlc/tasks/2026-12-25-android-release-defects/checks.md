## Automated checks

- Commit: `e83bdd3` on `fix/android-release-defects`
- Uncommitted changes: none (the checks ran on the committed code)
- Run at: 2026-12-27T09:15:51.117Z · node v26.15.1 on win32
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 6.8s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 5.9s | no errors |
| test | `npm test` | PASS | 0 | 2.8s | 87 tests: 87 pass, 0 fail |

**Overall: PASS**
