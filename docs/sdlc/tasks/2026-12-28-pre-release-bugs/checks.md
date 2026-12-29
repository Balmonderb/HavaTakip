## Automated checks

- Commit: `a6be4d4` on `fix/pre-release-bugs`
- Uncommitted changes: none (the checks ran on the committed code)
- Run at: 2026-12-29T08:15:31.565Z · node v26.15.0 on win32
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 6.4s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 3.5s | no errors |
| test | `npm test` | PASS | 0 | 2.0s | 108 tests: 108 pass, 0 fail |

**Overall: PASS**
