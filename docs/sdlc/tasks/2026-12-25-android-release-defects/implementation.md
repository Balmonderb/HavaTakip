# Implementation — 2026-12-25-android-release-defects
- Agent: software-developer · Stage: 5 Implementation · Status: complete
- Inputs read: task.md, requirements.md, design.md; AGENTS.md; testing.md; the files changed below; installed `expo-status-bar` and `expo-router` sources; Expo SDK 58 `status-bar` docs
- Date: 2026-12-25

## Summary
T-1 to T-7 are implemented as designed. Nothing was run on a device; every manual AC is open.

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/lib/http.ts` | `userAgentFor`, `setUserAgent`; `request` adds the header when a value is set and the caller sent none | T-1 |
| `src/app/_layout.tsx` | sets the User-Agent except on web; Android status bar style by theme, before `OpeningScreen` | T-1, T-5 |
| `src/lib/trip.ts` | `parseTripRequest` (FR-3 rules) | T-2 |
| `src/app/result.tsx` | uses it; exports `ErrorBoundary` with existing texts | T-2 |
| `src/lib/shared-inbox.ts`, `src/app/handle-share.tsx` | blank share ignored; `null` means unreadable and still shows the error | T-3 |
| `src/components/tutorial.tsx`, `src/components/feedback-button.tsx` | Android insets; `key={scale}` on the modals, Android only | T-4 |
| `src/components/opening-screen.tsx` | light status bar icons while mounted, Android only | T-5 |
| `app.config.js` | `withSizeChanges` plugin, always listed; comment updated | T-6 |

## Tests added or updated
| AC | Test | File |
| --- | --- | --- |
| AC-1 | "her servise giden istek uygulamanin kimligini tasir, ..." | `tests/http.test.ts` (new) |
| AC-2 | "surum bilinmiyorsa kimlik yalnizca uygulama adidir" | same |
| AC-3 | "kimlik ayarlanmamissa (web) basliklar oldugu gibi gider" | same |
| FR-1 | "cagiranin verdigi User-Agent ezilmez, ..." (also cancellation) | same |
| AC-7 | "sonuc linki: kurala uymayan her alan hata firlatmadan reddedilir" | `tests/trip-request.test.ts` (new) |
| AC-8 | "sonuc linki: uygulamanin kurdugu her istek ..." | same |
| AC-9 | "sonuc linki: gecmis ya da tahmin disindaki zaman ..." | same |
| AC-20 | "Android: yazi ve ekran boyutu degisikligi eklenir, ..." and "Android: degerler ikinci kez ..." | `tests/app-config.test.ts` (new) |
| AC-23 | "bos paylasim yok sayilir, okunamayan ve linksiz paylasim hata verir" | `tests/lib.test.ts` |

- AC-1 drives all six services through the real `src/lib` functions; none needed the `request` fallback. The test sets a dummy Google key before importing `routing.ts`.
- Checked in a scratch copy with the old behavior put back: the tests for AC-1, 2, 7, 20 and 23 fail. With a User-Agent that is always sent, AC-3 fails.
- AC-8 and AC-9 also pass with the old, looser check. They guard against the new validation rejecting too much; against the old code itself they fail only because `parseTripRequest` does not exist.

## Deviations from the plan
None.

## Checks run
Produced by `.claude/skills/quality-gates/scripts/run-gates.ts` at 2026-12-25T18:22:07.916Z, commit `4337b86` on `fix/android-release-defects` plus the 14 uncommitted code and test files of this task, node v26.15.0 on win32.

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 3.9s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 3.0s | no errors |
| test | `npm test` | PASS | 0 | 1.4s | 87 tests: 87 pass, 0 fail |

**Overall: PASS** (baseline: 77 tests)

An earlier run in this session failed typecheck on five errors in the new `tests/http.test.ts`; they were fixed before this run.

## Platform notes
- **Android**: needs a new native build (manifest). Start with AC-22 for display size: whether text takes its new size without a restart is not settled. Then AC-13, 14, 16, 18, 21, 24. A modal left open during a display size change is rebuilt, so its slide animation plays again; step and message are kept in state above it.
- **iOS**: User-Agent, link validation, error boundary and blank share only. Modal and status bar code is behind Android checks.
- **Web**: link validation and error boundary; no User-Agent (AC-6).

## Assumptions
None beyond design.md.
## Risks and open questions
- **non-blocking**: AC-22 for display size (design.md section 5 has the fallback).
- **non-blocking**: a recent trip stored with data that breaks FR-3 now shows the missing-details message. The app does not write such records.
## Knowledge updates proposed
As listed in design.md; nothing to add.
## Handoff notes
- AC-12 needs a temporary `throw` in `result.tsx`; none is in the code now.
- Not run: device checks, prebuild, Android build, `expo-doctor` (outside the assignment).
