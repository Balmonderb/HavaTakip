# Test report — 2026-12-25-android-release-defects
- Agent: manager (decision 2 in task.md) · Stage: 6 Testing · Status: complete
- Date: 2026-12-25

## Environment
Release APK of this branch, x86_64, built in a temporary clone. Android 17 emulator, 1280×2856 px at 480 dpi. No Google keys and no feedback form URL. For AC-12 only, the clone held a temporary `throw` for one test name; it is not in the repository.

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
| 22 | PASS after a fix | plan screen: all 28 elements equal a fresh start for font size, within 2 px for display size. Result screen: 35 of 35 equal for font size. Map labels not checked (KI-9) |
| 24 | PASS | shared route kept, no error |
| 25 | PASS (Android) | "hello" shows the missing link message |

## Bugs found
- **AC-22, fixed in `e9a9d1a`**: text inside the `Stack` kept its old size after a font size change. Repeated after the fix: equal in both directions.
- KI-10: the error screen stays when a new link arrives. Accepted.

No crash or ANR in any run.

## Device checklist still open
**iOS** (Mac or iPhone)
- [ ] Search a place, share a Maps link with a stop, open a recent trip (AC-5, AC-11)
- [ ] Open `havatakip://result?trip={}`: message, no crash (AC-10)
- [ ] Tutorial and feedback: same space at the top as before; status bar readable in both themes (AC-15, AC-19)
- [ ] Share "hello": missing link message (AC-25)

**Android**
- [ ] Share a `maps.app.goo.gl` link with a stop (AC-5); open a recent trip (AC-11)
- [ ] Feedback with the keyboard open: "Send" is reachable (AC-14)
- [ ] Display size change with a forecast open, and with text typed in the feedback form: nothing is lost (AC-21)
- [ ] A physical phone, and one version below Android 15 (AC-13, AC-14, AC-16)
- [ ] With a Maps key: marker labels after a font size change (KI-9)
- [ ] Language menu open during a display size change: it stays open and correctly placed (D-012)

**Web**
- [ ] Search a place and open a forecast; no `user-agent` preflight in the network panel (AC-6)
