# Test report — 2026-12-25-android-release-defects
- Agent: manager (decision 2 in task.md) · Stage: 6 Testing · Status: complete
- Date: 2026-12-25

## Environment
Release APK of this branch, x86_64, built in a temporary clone. Android 17 emulator, 1280×2856 px at 480 dpi. No Google keys and no feedback form URL, except for the 2026-12-27 retest below, which had a Maps key. For AC-12 only, the clone held a temporary `throw` for one test name; it is not in the repository.

## Acceptance criteria
| AC | Result | Evidence |
| --- | --- | --- |
| 1, 2, 3, 7, 8, 9, 20, 23 | PASS | automatic tests, listed in implementation.md |
| 4 | PASS | "Ankara" and "Izmir" gave suggestions; forecast opened, 621 km |
| 5 | NOT TESTED | needs a real `maps.app.goo.gl` link; a full Google Maps link worked |
| 6 | NOT TESTED | web needs a browser check |
| 10 | PASS (Android) | app closed and open: message shown, back leads to the plan screen |
| 11 | PARTLY (Android) | typed trip opened. A coordinates-only link filled the form; its forecast and a recent trip were not opened in this build |
| 12 | PASS | error message, "Try again" and header shown; back works |
| 13 | PASS | "Skip" at y 204, below the status bar (156 px); closed when tapped in the middle. Top edge not tapped separately |
| 14 | PARTLY | "Close" reacts on its top edge (y 210). "Send" with the keyboard open was not checked |
| 15, 19 | NOT TESTED | iOS and web |
| 16, 17 | PASS | status bar flag read in both themes for plan, tutorial, feedback and language menu, and after switching the theme on the plan and result screens |
| 18 | PASS | light icons on the opening screen, dark in the first-run tutorial and on the plan screen |
| 21 | PARTLY | places, notice, open planner and chosen day kept after font and display size changes; result kept after a font size change. A display size change on the result, and either change with a modal open, were not checked |
| 22 | PASS after two fixes | See "Retest of AC-22". The first fix (`e9a9d1a`) passed on 2026-12-25 only because of timing and failed on 2026-12-27 |
| 24 | PASS | shared route kept, no error |
| 25 | PASS (Android) | "hello" shows the missing link message |

## Bugs found
- **AC-22, fixed in `e9a9d1a`**: text inside the `Stack` kept its old size after a font size change. Repeated after the fix: equal in both directions.
- **AC-22 again, fixed in `18c246f` and `c2c9998`**: `e9a9d1a` did nothing when the size changed with the app on screen, and remounted the text too early when it changed in the background. Cause and new approach: D-012.
- KI-12: a size change while typing selects the text in the field. React Native behavior, also in the earlier build. Accepted.
- KI-13: at the largest font size the app name and the times wrap in the middle. Also after a fresh start. Accepted for this task.
- KI-10: the error screen stays when a new link arrives. Accepted.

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

## Device checklist still open
**iOS** (Mac or iPhone)
- [ ] Search a place, share a Maps link with a stop, open a recent trip (AC-5, AC-11)
- [ ] Open `havatakip://result?trip={}`: message, no crash (AC-10)
- [ ] Change the text size with the app open: the text follows, as before (D-012 does not change iOS)
- [ ] Tutorial and feedback: same space at the top as before; status bar readable in both themes (AC-15, AC-19)
- [ ] Share "hello": missing link message (AC-25)

**Android**
- [ ] Share a `maps.app.goo.gl` link with a stop (AC-5); open a recent trip (AC-11)
- [ ] Feedback with the keyboard open: "Send" is reachable (AC-14)
- [ ] Display size change with text typed in the feedback form: nothing is lost (AC-21)
- [ ] A physical phone, and one version below Android 15 (AC-13, AC-14, AC-16, AC-22)
- [ ] TalkBack: the first swipe on a screen does not read "00000000" (D-012)
- [ ] Language menu open during a display size change: it stays open and correctly placed (D-012)

**Web**
- [ ] Search a place and open a forecast; no `user-agent` preflight in the network panel (AC-6)
