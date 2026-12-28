## Automated checks

- Commit: `af8ac31` on `fix/android-release-defects`
- Uncommitted changes: none (the checks ran on the committed code)
- Run at: 2026-12-28T11:45:43.271Z · node v22.24.0 on linux
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.1s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 2.9s | no errors |
| test | `npm test` | PASS | 0 | 1.4s | 92 tests: 92 pass, 0 fail |

**Overall: PASS**
