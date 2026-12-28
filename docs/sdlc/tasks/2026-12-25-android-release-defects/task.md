---
id: 2026-12-25-android-release-defects
title: Fix the Android defects found in the Play readiness assessment
type: bug
track: L
stage: 9 release readiness
status: ready-for-review
branch: fix/android-release-defects
base: main
requested_by: Baran
created: 2026-12-25
updated: 2026-12-28
---

# Fix the Android defects found in the Play readiness assessment

## Objective
Fix five defects seen in the release build on an Android 17 emulator, so that place search, onboarding and planning work and bad input cannot crash the app.

## Request
> Manager's proposal, 2026-12-25 (translated): "As a first step I suggest fixing only the defects in the code: place search, crash, the 'Skip' button, status bar and the font size problem. […] Shall I start fixing these five defects on a separate branch?"
>
> Baran, 2026-12-25: "Düzeltmeye başla" ("Start fixing")

## Track
L: item 5 needs a native Android setting in `app.config.js`. Items 1–4 alone would be S or M.

## Defects and evidence
From `GOOGLE_PLAY_RELEASE_READINESS.md` (branch `feature/google-play-release-readiness`, commit `e83d8bc`; read it with `git show e83d8bc:GOOGLE_PLAY_RELEASE_READINESS.md`). Observed on the release APK, Android 17, 1280×2856 px at 480 dpi.

| # | Report | Defect | Cause found |
| --- | --- | --- | --- |
| 1 | E3 | Place search always fails: "Place search isn't available right now." | Photon answers HTTP 403 to the User-Agent `okhttp/4.9.2` and 200 to `HavaTakip/1.0`. `src/lib/http.ts` sets no User-Agent; Expo's `fetch` does not get React Native's default one. |
| 2 | C6, A10 | `havatakip://result?trip=<json>` with places without `name` closes the app: `TypeError: Cannot read property 'split' of undefined` | `parseRequest` in `src/app/result.tsx` checks only that three fields exist; `tripTitle` then throws while rendering. No error boundary exists. The link can be opened from any web page. |
| 3 | E1 | Onboarding "Skip" does not react (y 48–120 px, status bar 0–156 px); feedback "Close" reacts only on its lowest strip | The tutorial applies only the bottom inset and the feedback modal none; `presentationStyle="pageSheet"` has an effect only on iOS |
| 4 | A11 | Status bar icons are white on white in the light theme | No status bar style is set anywhere in `src` |
| 5 | A12 | Changing the font or display size while the app is open restarts it on the first screen; the plan is lost. If the app was opened through sharing, the restart also shows "No Google Maps or Apple Maps link found in the text." | `fontScale` and `density` are missing from `android:configChanges`; the share is delivered again without its text |

## Out of scope
Permissions, backup, keys, privacy policy, signing, service terms, attribution and dependency updates.

## Baseline
`lint PASS (no problems), typecheck PASS (no errors), test PASS (77 tests: 77 pass, 0 fail)` at `4337b86`.

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | requirements-analyst | done | requirements.md |
| 3–4 Design and plan | mobile-architect | done | design.md |
| 5 Implementation | software-developer | done | implementation.md |
| 6 Testing | manager (decision 2) | done | test-report.md, checks.md |
| 7 Review | code-reviewer | done | review.md |
| 8 Documentation | manager (decision 2) | done | release.md |
| 9 Release readiness | manager (decision 2) | done | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | 25 testable ACs, no blocking question. Baran approved the five defects and the fixes the report describes, before this document was written; it adds nothing beyond them (the error boundary, FR-6, is in the report's actions for A10). | 2026-12-25 |
| G2 Design ready | PASS | design.md: files, order and verification per task; the native change is the one Baran approved (decision 1) | 2026-12-25 |
| G3 Implementation complete | PASS | implementation.md; changed files match the plan; 87 of 87 tests | 2026-12-25 |
| G4 Automated checks pass | PASS | checks.md: lint, typecheck, 92 of 92 tests on `c3a67a4` | 2026-12-28 |
| G5 Acceptance verified | PASS | test-report.md: every automatic AC has a passing test; manual ACs checked on Android or listed as open device steps; AC-22 and AC-16 retested | 2026-12-28 |
| G6 Review clear | PASS | review.md: APPROVE for `726b886`, and for the follow-ups `e9a9d1a`, `e83bdd3`, `18c246f` (2 MINOR, fixed) and `7eb24b8` (1 MINOR, 1 NIT, fixed); the first NIT is KI-10 | 2026-12-28 |
| G7 Docs updated | PASS | architecture.md, decisions.md (D-012), known-issues.md, testing.md | 2026-12-25 |
| G8 Ready for review | PASS | release.md; PR #11 open | 2026-12-28 |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 to T-7 | as listed in design.md | software-developer, one call | done |

## Decisions
| # | Decision | By | Date | Recorded in decisions.md? |
| --- | --- | --- | --- | --- |
| 1 | Fix these five defects, including the font size problem, whose fix the report describes as `fontScale\|density` in `configChanges` through a config plugin | Baran | 2026-12-25 | D-012 |
| 2 | Baran asked to optimize the agents ("agentları optimize edip kullan"). The manager does testing and documentation instead of two more agents; design, code and an independent review stay with agents. | Baran (request), manager (split) | 2026-12-25 | no, task only |

## Risks and blockers
- iOS cannot be checked on this machine.

## Open questions
| # | Question | Blocking? | Asked | Answer |
| --- | --- | --- | --- | --- |

## Stakeholder feedback
| Date | From | Feedback (verbatim) | Evaluation | Routed to |
| --- | --- | --- | --- | --- |
| 2026-12-25 | Baran | "gerekmedikçe sh'i kapat / agentları optimize edip kullan" | Accepted: builds and the emulator run only when needed; fewer agents (decision 2) | process |
| 2026-12-26 | balmonderb | PR #11 review, no blocking or major finding. (1) map marker labels may keep the old size; (2) the language menu has no `key={scale}`; (3) shares without text are silent on Android: "Is it acceptable?"; (4) the privacy policy (#10) should list the app version sent to every service. | (1), (2) accepted, small fixes. (3) behavior kept: FR-13 asks for it, and `expo-sharing` cannot tell a share without text from one delivered again; recorded as KI-11, stakeholders may decide otherwise. (4) belongs to PR #10, no change here. | (1), (2) stage 5; (3) docs |
| 2026-12-27 | Baran | "check PR 11, balmonderb reviewed. fix the findings, if they make sense" | as above | stage 5 |
| 2026-12-27 | Baran | "fix the text size problem in the pull request" | Accepted: a check with a Maps key showed that AC-22 fails again. No native code, permission or dependency, so track S path. | stage 5 |
| 2026-12-27 | Baran | PR #11 checks on Android 14 and 17: status bar icons invisible in the modals on Android 14 (AC-16); add the results to test-report.md and the PR checklist; consider a known-issues entry for the missing system bars | Accepted: small fix, no native code. balmonderb proposed setting the style again in `onShow`; confirmed and used. Entry added as KI-14. | stage 5, docs |
| 2026-12-28 | Baran | "Fix and update PR" (answer to: fix the Android 14 status bar icons in PR 11 and update its description to cover both fixes) | as above | stage 5 |
| 2026-12-28 | balmonderb | PR #11 iOS check on `1a832f9`: no regression. Two older iOS bugs (text size, language menu and VoiceOver): "I suggest adding both to `known-issues.md` and fixing them separately after the merge. Is that OK for you?" | Accepted: neither is caused by this branch. Recorded as KI-15 and KI-16. | docs |
| 2026-12-28 | Baran | "Yes push changes / Post the reply and merge to main" (answer to: push the two doc updates, update the PR description, and post a reply agreeing to fix the iOS bugs after the merge) | Accepted. Baran asked for the merge after being told that the physical Android phone and TalkBack checks are still open; they stay listed in test-report.md. | docs, merge |

## Activity log
- 2026-12-25 manager: task created on branch `fix/android-release-defects` (track L).
- 2026-12-25 manager: G1 PASS. Baran did not review requirements.md itself; the closing report lists its additions (error boundary on the result screen, year 2100 limit).
- 2026-12-25 manager: G2 and G3 PASS, fixes committed (`726b886`). Review: APPROVE, one optional NIT (review.md), confirmed on the emulator: a new link opened while the error screen shows stays hidden until "Try again".
- 2026-12-25 manager: emulator, release build, Android 17. Passed: "Skip", status bar icons in the light theme and on the opening screen, place search and forecast for Ankara to Izmir (AC-4), bad link with the app open and closed (AC-10), error screen through a temporary throw in the build copy only (AC-12).
- 2026-12-25 manager: AC-22 failed first for font size: text inside the Stack kept its old size until something else on the screen changed. Display size was correct. Fixed with the fallback named in design.md section 5, keyed by `fontScale`: `ThemedText` is remounted on Android. After that, all 28 elements of the plan screen match a fresh start for font size, and within 2 px for display size.
- 2026-12-25 manager: paused because Baran restarts the computer. **Next**: emulator checks of the feedback "Close" button, dark theme, filled form kept (AC-21), shares (AC-24, AC-25) and the result screen; re-review of the `themed-text.tsx` change; docs; G4 to G8. The build copy with the current APK is in `C:\hv`; delete it at the end.
- 2026-12-25 manager: resumed after the restart. The remaining emulator checks passed except those listed as open in test-report.md; no crash. Re-review: APPROVE, one MINOR recorded as KI-9. Web export builds. Emulator closed, `C:\hv` deleted.
- 2026-12-25 manager: the git guard blocked one `git checkout -- .` in the temporary clone; the step was not needed and was dropped. One build failed on the Windows path length limit because `expo prebuild` had removed the setting for it in the clone; it was added again.
- 2026-12-27 manager: PR #11 review handled on the track S path (workflow §6). The manager made the two one-line `key` fixes itself instead of calling the developer. The marker redraw was checked in the `react-native-maps` 1.29.11 source: a label that changes size triggers the layout listener that redraws the marker. Not tried on a device. Lint, typecheck and 87 of 87 tests pass, after installing locked dev packages that were missing on this machine.
- 2026-12-27 manager: G4 PASS on `e83bdd3` (checks.md). G6 PASS: focused re-review by an independent agent, APPROVE with one NIT on the KI-11 wording, corrected.
- 2026-12-27 manager: AC-22 failed in a build with a Maps key, on the plan screen too. Cause found in the React Native 0.88.2 source and confirmed on the emulator (D-012, "Revised"). The manager wrote the fix itself instead of calling the developer, because the cause and the change came out of the same measurements; an independent agent reviewed it: APPROVE, 2 MINOR, both fixed. Five hook tests added.
- 2026-12-27 manager: retest of AC-22 passed on the final code (test-report.md). KI-9 closed, KI-12 and KI-13 added. The build ran in a separate worktree, removed afterwards.
- 2026-12-28 manager: AC-16 failure reproduced on an Android 14 emulator, then fixed with one hook used by the three modals. The manager wrote it itself: a few lines, along balmonderb's proposal. Retest passed on Android 14 and 17, independent review APPROVE. AC-22 also passed on Android 14. The posted iOS, Android and web results were added to test-report.md.
- 2026-12-28 manager: KI-15 and KI-16 added and the iOS result recorded in test-report.md. Documentation only; checks run again (checks.md).

## Remaining manual steps
- [x] iOS checks on a simulator (test-report.md)
- [ ] Physical Android phone and TalkBack checks (test-report.md)
- [x] Push branch and open pull request (PR #11)
- [ ] Merge into main (requested by Baran on 2026-12-28, before the two Android checks above)

## Retrospective
- Text on screens did not follow the font size although the header did; only the comparison with a fresh start, element by element, showed it. Worth repeating for similar settings.
- The time estimate given to Baran was too short because it left no room for a failed check.
- The AC-22 check of 2026-12-25 passed by luck: it covered one way of changing the setting, once. A setting that can change with the app on screen or in the background needs both, and the test must first be seen to fail on the old build.
- AC-16 passed on Android 17 only, although requirements.md asked for one version below 15. System bar behavior differs between Android versions, so such criteria need both from the start.
