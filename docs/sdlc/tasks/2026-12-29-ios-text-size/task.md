---
id: 2026-12-29-ios-text-size
title: Text follows the text size setting on iPhone while the app is open
type: bug
track: L
stage: 9 release readiness
status: ready-for-review
branch: fix/ios-text-size
base: main
requested_by: balmonderb
created: 2026-12-29
updated: 2026-12-29
---

# Text follows the text size setting on iPhone while the app is open

## Objective
When someone changes the text size on an iPhone while HavaTakip is open, all text takes the new size at once. Today most text on the plan and forecast screens keeps its old size until a restart (KI-15).

## Request
balmonderb, 2026-12-28:
> yes, make both changes, reply to Baran, then start iOS fixes

balmonderb, 2026-12-28, asked to approve using the Android fix on iPhone:
> yes, approve it, push the branch, open the PR and ask Baran

Baran, 2026-12-28, in PR #13:
> **Baran's answer on D-012: yes.** The text size fix may be used on iPhone too, in its own branch and PR, with D-012 and KI-15 updated there. Before that PR is merged, please check with VoiceOver that the hidden "00000000" measuring text is not read out, and try the feedback window, which was not covered in your trial.

balmonderb, 2026-12-29:
> you can choose all problems wit agent for just my branch

## Track
L, because it changes a recorded decision (D-012: "on Android only"). Both stakeholders approved this exact one-line change before the task started, which serves as G1 and G2. There are no separate requirements.md and design.md: the change is one condition in code that already exists and is described in D-012, and balmonderb left the way of working to the manager. All other stages run.

## Design
`TextSizeProvider` returns its children without the measuring text on every platform except Android. It will do so only on web. `ThemedText` and the map labels already use `useTextSizeKey()`. On iPhone the whole map marker is rebuilt too, not only its text: a marker grows with its content but never shrinks (found in review, `AIRMapMarker.m`).

- **Tried on 2026-12-28** (iPhone 18 Pro simulator, iOS 27.2, `b38ffa4` plus this change): all text sizes on the plan screen and in the help window match a fresh start, after making the text larger, after going back, and (plan screen) after a change in the background. On the forecast screen the text matches, and the map labels and visible rows look right in screenshots.
- **Alternative:** `useWindowDimensions().fontScale` as the key. Rejected in D-012 for Android; one mechanism for both platforms is simpler.
- **Modals:** `key={scale}` stays Android only. It exists for the display size, which iPhones cannot change while an app is open in the same way, and the help window already resizes.

## Acceptance criteria
| # | Criterion | How |
| --- | --- | --- |
| AC-1 | Given the plan screen, when the text size is made larger and then normal again while the app is on screen, then every text has the size it has after a fresh start | manual-ios (simulator) |
| AC-2 | The same for the forecast screen, with map labels and list rows | manual-ios (simulator) |
| AC-3 | The same when the size changes while the app is in the background | manual-ios (simulator) |
| AC-4 | Given the help window, the feedback window or the language menu is open, when the text size changes, then its text takes the new size, the window stays open, and a typed feedback message is kept | manual-ios (simulator) |
| AC-5 | The form keeps its places when the text size changes | manual-ios (simulator) |
| AC-6 | The measuring text "00000000" is not in the iOS accessibility tree, and VoiceOver does not read it | manual-ios (tree on the simulator, VoiceOver on an iPhone) |
| AC-7 | Android and web behave as before | review, `npm test` |

## Baseline
Automated checks on the base before any change: lint PASS, typecheck PASS, test PASS (92 tests: 92 pass, 0 fail), overall PASS at `53aadf7`.

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | manager | done | task.md |
| 3–4 Design and plan | manager | done | task.md |
| 5 Implementation | software-developer | done | implementation.md |
| 6 Testing | manager (simulator); no new unit test, because `node --test` cannot run these components | done | task.md, checks.md |
| 7 Review | code-reviewer | done | review.md |
| 8 Documentation | docs-release-engineer | done | release.md |
| 9 Release readiness | docs-release-engineer, manager | done | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | AC-1 to AC-7; approved by both stakeholders (see Request and Track) | 2026-12-29 |
| G2 Design ready | PASS | "Design" above; the change was approved by both stakeholders | 2026-12-28 |
| G3 Implementation complete | PASS | implementation.md; only the T-1 files changed | 2026-12-29 |
| G4 Automated checks pass | PASS | checks.md: lint, typecheck, 92 of 92 tests | 2026-12-29 |
| G5 Acceptance verified | PASS | "Test evidence" below: simulator, and VoiceOver and text size on a real iPhone; Android is open | 2026-12-29 |
| G6 Review clear | PASS | review.md: APPROVE; the MINOR is corrected and re-reviewed | 2026-12-29 |
| G7 Docs updated | PASS | D-012 revised, KI-15 removed, KI-13 extended, architecture.md | 2026-12-29 |
| G8 Ready for review | PASS | release.md. The VoiceOver check that Baran asked for is done; Baran's review and the Android check are open | 2026-12-29 |

## Test evidence
XCUITest on the iPhone 18 Pro simulator (iOS 27.2), development build. "Fresh" means the app was started again at that text size. The test is not in the repository.

| AC | Result |
| --- | --- |
| AC-1 | Large to extra-extra-extra-large: all 12 texts have the fresh size; back to normal: also. Control: all 12 differ between the two sizes |
| AC-2 | All 10 texts change, and return to exactly the earlier sizes. Map labels: after the largest accessibility size and back, the first version left every label up and to the left of its point. After the correction they sit on their points, the selected label stays highlighted, and the moved map does not jump (screenshots) |
| AC-3 | Changed in the background: all 12 texts have the fresh size |
| AC-4 | Feedback window: all 14 texts have the fresh size, both ways; the window stays open and the typed message is kept. Help window: all 20 texts. Language menu: same as fresh (screenshots; its row height does not depend on this size) |
| AC-5 | Start and destination are kept |
| AC-6 | "00000000" is not in the accessibility tree on the plan and forecast screens and in the feedback window. VoiceOver on a real iPhone does not read it on the plan and forecast screens; the feedback window was not tried with VoiceOver |
| AC-7 | review.md; 92 of 92 tests pass. Not run on Android or web |

AC-1 and AC-3 to AC-6 ran on `7cf9f46`; the forecast and map checks ran again after the marker correction, which changes only `route-map.tsx`.

**Real iPhone (iPhone 17 Pro, iOS 27.3.1, Release build `4430309`, by hand, balmonderb, 2026-12-29), all OK:** VoiceOver does not read "00000000" on the plan and forecast screens; with the app open, the text on both screens gets bigger and smaller again, the map labels stay on their points and the chosen places are kept. The language menu check from PR #13 was done with the same build.

**Found, older than this task:** at the accessibility text sizes the header breaks "HavaTakip" into up to 5 lines on iPhone, the "?" button is cut off and the lamp label is shortened, also after a fresh start. This belongs with KI-13.

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 | `src/components/text-size-provider.tsx`, comments in `src/hooks/use-text-size.ts`, `src/components/themed-text.tsx`, `src/components/route-map.tsx`, one test name in `tests/use-text-size.test.ts` | software-developer | done |

## Activity log
- 2026-12-29 manager: task created on branch `fix/ios-text-size` from `53aadf7`.
- 2026-12-29 software-developer: T-1 done, committed as `7cf9f46`.
- 2026-12-29 code-reviewer: APPROVE with 1 MINOR (iPhone map labels may move off their points). Manager confirmed it on the simulator; the developer corrected it and the manager tested it again.
- 2026-12-29 code-reviewer: re-review of `01e1932`: APPROVE, no new findings.
- 2026-12-29 docs-release-engineer: knowledge files and release.md done; manager read the diff. Ready for review; not pushed.
- 2026-12-29 balmonderb: "Text size fix: push the branch, open its PR and ask Baran to review it."
- 2026-12-29 balmonderb: real iPhone checks: "all results are ok, add them to PR #15". Manager recorded them and removed KI-16.

## Remaining manual steps
- [x] VoiceOver on a real iPhone (balmonderb, 2026-12-29): swipe through the plan screen from the top; "00000000" is not read (also on the forecast screen)
- [x] Change the text size on a real iPhone with the app open (balmonderb, 2026-12-29)
- [ ] Android: a quick check that the text size still follows the setting
- [x] Push branch and open pull request (balmonderb, 2026-12-29)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
- One rework loop: the text fix alone moved the map labels on iPhone. The reviewer found it by reading the map library; the first simulator check compared text sizes only, not positions.
- Next time a view is resized inside a native map marker, compare screenshots after growing and after shrinking.
