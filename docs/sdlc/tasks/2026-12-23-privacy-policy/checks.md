## Automated checks

- Commit: `d1bbc7c` on `feature/privacy-policy-pages`
- Uncommitted changes: 9 uncommitted file(s) included: docs/knowledge/known-issues.md, docs/site/privacy/en/index.html, docs/site/privacy/tr/index.html, src/hooks/use-recent-trips.ts, tests/privacy-policy.test.ts, tests/widget-writes.test.ts, tests/clear-history-screen.test.ts, tests/render-screen.ts, tests/result-screen.test.ts
- Run at: 2026-12-30T13:11:21.632Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 0.9s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.0s | no errors |
| test | `npm test` | PASS | 0 | 1.7s | 194 tests: 194 pass, 0 fail |

**Overall: PASS**
