## Automated checks

- Commit: `d12018b` on `fix/pre-release-bugs`
- Uncommitted changes: none (the checks ran on the committed code)
- Run at: 2026-12-29T11:34:47.410Z · node v22.24.0 on linux
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 11.4s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 4.4s | no errors |
| test | `npm test` | PASS | 0 | 1.9s | 110 tests: 110 pass, 0 fail |

**Overall: PASS**
