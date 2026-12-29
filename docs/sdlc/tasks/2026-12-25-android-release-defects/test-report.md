# Test report — 2026-12-25-android-release-defects
- Agent: manager (decision 2 in task.md) · Stage: 6 Testing · Status: complete
- Date: 2026-12-25

## Environment
Release APK of this branch, x86_64, built in a temporary clone. Android 17 emulator, 1280×2856 px at 480 dpi. No Google keys and no feedback form URL, except for the 2026-12-27 retest below, which had a Maps key. For AC-12 only, the clone held a temporary `throw` for one test name; it is not in the repository. Later results come from the checks posted in PR #11: balmonderb on iOS (`b855c79`, iPhone 18 Pro simulator, iOS 27.2) and web (`1b14059`, headless Chrome 159), Baran on Android 14 and 17 emulators (`1b14059`, no Maps key). balmonderb checked iOS again on `1a832f9` (debug build, same simulator).

## Acceptance criteria
| AC | Result | Evidence |
| --- | --- | --- |
| 1, 2, 3, 7, 8, 9, 20, 23 | PASS | automatic tests, listed in implementation.md |
| 4 | PASS | "Ankara" and "Izmir" gave suggestions; forecast opened, 621 km |
| 5 | PASS | Android 14 and 17: a real `maps.app.goo.gl` link with a stop. iOS: full links with a stop, and a real short link without one |
| 6 | PASS | web: search, forecast through OSRM, map and labels; no `OPTIONS` request to any service |
| 10 | PASS | Android and iOS, app closed and open: message shown, back leads to the plan screen |
| 11 | PASS | typed trip; forecast of a coordinates-only link (Android 14, iOS); recent trip (Android 17, iOS) |
| 12 | PASS | error message, "Try again" and header shown; back works |
| 13 | PASS | "Skip" at y 204, below the status bar (156 px); closed when tapped in the middle. Android 14: top edge reacts too |
| 14 | PASS | "Close" reacts on its top edge (y 210), also on Android 14. "Send" is reachable with the keyboard open on Android 14 and 17 |
| 15, 19 | PASS (iOS) | same position of "Skip" and "Close" as on `main`; status bar readable in both themes |
| 16, 17 | PASS after a fix | Android 17: status bar flag read in both themes for plan, tutorial, feedback and language menu, and after switching the theme on the plan and result screens. Android 14 failed in the three modals; see "Retest of AC-16" |
| 18 | PASS | light icons on the opening screen, dark in the first-run tutorial and on the plan screen |
| 21 | PASS | places, notice, open planner and chosen day kept after font and display size changes. Result kept after both (Android 17). Feedback text kept after both, and the language menu stays open and in place (Android 14 and 17) |
| 22 | PASS after two fixes | See "Retest of AC-22". The first fix (`e9a9d1a`) passed on 2026-12-25 only because of timing and failed on 2026-12-27 |
| 24 | PASS | shared route kept, no error |
| 25 | PASS (Android, iOS) | "hello" shows the missing link message |

## Bugs found
- **AC-22, fixed in `e9a9d1a`**: text inside the `Stack` kept its old size after a font size change. Repeated after the fix: equal in both directions.
- **AC-22 again, fixed in `18c246f` and `c2c9998`**: `e9a9d1a` did nothing when the size changed with the app on screen, and remounted the text too early when it changed in the background. Cause and new approach: D-012.
- **AC-16 on Android 14, found by Baran, fixed in `7eb24b8`**: status bar icons white on white in the tutorial, feedback and language modals, light theme.
- KI-12: a size change while typing selects the text in the field. React Native behavior, also in the earlier build. Accepted.
- KI-13: at the largest font size the app name and the times wrap in the middle. Also after a fresh start. Accepted for this task.
- KI-10: the error screen stays when a new link arrives. Accepted.
- KI-15 and KI-16, found by balmonderb on iOS: text size changes are not followed while the app is open, and the language menu hides its languages from the accessibility tree. Both are also on `main` before this branch, so not caused by it; to be fixed separately.

No crash or ANR in any run.

## Retest of AC-22 (2026-12-27)
Release build with a Maps key, same emulator type. Every element was compared with a fresh start at the same setting. "On screen": setting changed while the app was visible. "Background": changed after leaving the app, then returned.

| Screen | Change | Result |
| --- | --- | --- |
| Plan | font 1.0 → 1.3 and back, on screen and background | equal, 28 elements, 0 px |
| Forecast with Google map and marker labels | the same four changes | equal, 39 and 49 elements, 0 px |
| Forecast | font 1.0 → 2.0, on screen | texts equal, 0 px; labels checked on a screenshot |
| Guide, language menu, feedback window open | font 1.0 → 1.3, on screen | equal, 8, 20 and 10 elements, 0 px |
| Plan, forecast | display size 480 → 540 dpi, on screen | texts within 1 px; the map keeps its position, so markers sit up to 31 px from a fresh start |

- The build before the fix fails the plan screen comparison in both situations, so the test detects the defect.
- Text typed in a place field, its suggestions and the keyboard stay (AC-21).
- The top edge of the back button works at the largest font size.
- No app crash in the log.

### AC-22 on Android 14 (2026-12-28)
Release build of `7eb24b8`, Android 14 emulator, 1080×2400 px at 420 dpi. Plan screen: font 1.0 → 1.3 and back, on screen and in the background, equal, 25 elements, 0 px. Forecast screen: the same change on screen, equal, 34 and 41 elements, 0 px; the comparison did not contain the map marker labels there.

## Retest of AC-16 (2026-12-28)
Release build of `7eb24b8`. Read for each window: the light status bar flag, and the contrast of the status bar in a screenshot.

| Check | Android 14 | Android 17 |
| --- | --- | --- |
| Before the fix, light theme: tutorial, language menu, feedback | FAIL, contrast 0 in all three and in the first-run tutorial | not repeated |
| Light and dark theme: plan, the three modals, plan after closing them | PASS | PASS |
| Display size change with each modal open | PASS | PASS |
| Theme change in both directions with each modal open | PASS | PASS |
| First-run tutorial after the opening screen (AC-18) | PASS | not repeated |

- No app crash in the log on either version.

## Device checklist still open
**iOS** (Mac or iPhone)
- [x] Change the text size with the app open (`1a832f9`): same result as on `main`, so no regression, but most text does not follow (KI-15). Text typed in feedback is kept.

**Android**
- [ ] A physical phone (AC-13, AC-14, AC-16, AC-22)
- [ ] TalkBack: the first swipe on a screen does not read "00000000" (D-012)
