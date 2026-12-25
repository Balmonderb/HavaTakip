## Automated checks

- Commit: `e9a9d1a` on `fix/android-release-defects`
- Uncommitted changes: 4 uncommitted file(s) included: docs/knowledge/architecture.md, docs/knowledge/decisions.md, docs/knowledge/known-issues.md, docs/knowledge/testing.md
- Run at: 2026-12-25T20:07:55.090Z · node v26.15.0 on win32
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 6.3s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 3.4s | no errors |
| test | `npm test` | PASS | 0 | 1.5s | 87 tests: 87 pass, 0 fail |

**Overall: PASS**
