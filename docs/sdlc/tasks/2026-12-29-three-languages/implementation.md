# Implementation — 2026-12-29-three-languages
- Agent: software-developer · Stage: 5 Implementation · Status: complete
- Inputs read: task.md, AGENTS.md, docs/knowledge/testing.md
- Date: 2026-12-29

## Summary
T-1: French, Hindi and Chinese are removed. `LANGUAGES` and `STRINGS` hold tr, en and es in that order; the `Language` type, `isLanguage` and the menu follow from them. No other app code changed.

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/lib/locales/fr.ts`, `hi.ts`, `zh.ts` | deleted | T-1 |
| `src/lib/strings.ts` | imports, `LANGUAGES` and `STRINGS` entries of the three languages removed | T-1 |
| `tests/features.test.ts` | new AC-1 test; date order proof moved to kept languages | T-1 |
| `tests/pre-release.test.ts` | guide text check keeps es, drops fr, hi, zh; "alti dilde" removed from the test name | T-1 |

## Tests added or updated
- New, `yalnizca tr, en ve es sunulur; kaldirilan diller kabul edilmez` (AC-1): exact codes and order, the same keys in `STRINGS`, and `isLanguage` accepts the three and rejects ar, fr, hi and zh. It replaces the old count (6) and `ar` checks.
- `tum diller tam ve kendi tarih bicimini kullanir`: Chinese was the only proof that the date order comes from the language, because tr, en and es share one order. Now the exact date of each kept language is checked, plus a made-up month-first `locale.date`, which fails if `formatDay` ignores the language's function.
- `tahmin uyarilari: ... her dilde var`: the es pattern is unchanged; the loop over all languages is unchanged.

## Deviations from the plan
None.

## Checks run
## Automated checks

- Commit: `a22f3ce` on `feature/three-languages`
- Uncommitted changes: 6 uncommitted file(s) included: src/lib/locales/fr.ts, src/lib/locales/hi.ts, src/lib/locales/zh.ts, src/lib/strings.ts, tests/features.test.ts, tests/pre-release.test.ts
- Run at: 2026-12-29T13:12:47.035Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.0s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 111 tests: 111 pass, 0 fail |

**Overall: PASS**

## Platform notes
No platform-specific code changed. On iOS and Android, check AC-3 (a saved fr, hi or zh falls back, and choosing again works) and AC-4 (menu with 3 rows, also at a large text size). Neither was run here: MANUAL.

## Assumptions
None.
## Risks and open questions
- **non-blocking**: the fallback in `src/hooks/use-language.tsx` has no automated test; only `isLanguage`, which it uses, is tested.
## Knowledge updates proposed
- `docs/knowledge/known-issues.md`: KI-19 is only about the French guide, so it can be closed. KI-17 names the Hindi and Chinese rows and needs a new check with 3 rows.
- `README.md:95` and `docs/knowledge/architecture.md:96` still list the removed languages (T-2).
## Handoff notes
- The codes fr, hi and zh remain in `tests/features.test.ts` on purpose: AC-1 needs them to prove rejection.
