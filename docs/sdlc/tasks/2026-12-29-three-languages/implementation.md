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

## Rework: AC-4
At the largest text size the menu's box covered only the first row and the selected row had no name.

**Cause:** `menuName` had `flex: 1` (basis 0), so the name counted as 0 wide when the menu's width was measured, and the box stayed at `minWidth` 180. A small program running React Native's own Yoga source reproduced this: box 180 wide and about 308 high, selected name 0 wide.

**Change** (`src/components/app-header.tsx` only):
- `menuName` uses `flexGrow: 1, flexShrink: 1`, so the name's real width counts and can still shrink.
- The menu has `maxWidth` = screen width minus 16 on each side.
- The name has `numberOfLines={1} adjustsFontSizeToFit`, as in `trip-planner.tsx`. Without it "Español" still breaks on a 402 pt iPhone: it needs about 198 pt and gets about 189.

**Calculated with Yoga** (Latin text widths measured with the macOS system font; not a device result):

| Text size | Screen width | Box | "Español", selected |
| --- | --- | --- | --- |
| normal | 320–430 | 180 x 141, same as before | full size |
| 2.0 | 320–430 | 236 x 177 | full size |
| iOS largest | 402 | 370 x 309 | about 95% |
| iOS largest | 375 | 343 x 309 | about 82% |
| iOS largest | 320 | 288 x 309 | about 54%, still about twice the normal size |

**Short screens:** no scrolling added. Each name stays on one line, so the menu is at most about 309 high and ends near y 427 when it starts at y 118, which fits a 568 pt high screen.

**To check (MANUAL, not run):** iOS at the largest text size and at normal size; Android at font size 2.0 with the largest display size; each with every language selected.

#### Automated checks

- Commit: `1eeb7cb` on `feature/three-languages`
- Uncommitted changes: 5 uncommitted file(s) included: README.md, docs/knowledge/architecture.md, docs/knowledge/decisions.md, docs/knowledge/known-issues.md, src/components/app-header.tsx
- Run at: 2026-12-29T13:19:50.397Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 2.0s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.3s | no errors |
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
