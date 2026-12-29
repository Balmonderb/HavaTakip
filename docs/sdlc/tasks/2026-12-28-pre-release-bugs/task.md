---
id: 2026-12-28-pre-release-bugs
title: Fix five bugs found in the store readiness check
type: bug
track: M
stage: 9 release readiness
status: ready-for-review
branch: fix/pre-release-bugs
base: main
requested_by: Baran
created: 2026-12-28
updated: 2026-12-29
---

# Fix five bugs found in the store readiness check

## Objective
Remove five defects that give drivers wrong or misleading information, before the app goes to the App Store and Google Play.

## Request
> Manager's question, 2026-12-28: "Do you want me to have the team fix the five bugs above on a new branch in the HavaTakip repo, without pushing anything?" The five, as listed there:
> - Late arrival: for "Arrive by 23:15", the app suggested a departure that arrives at 23:42.
> - Impossible routes: New York to Ankara shows as a 4,580 km drive.
> - Wrong place: the first result for "Manisa" is the province's centre, about 60 km from the city.
> - Widget: it shows an error text if added before the first trip (seen on Android, likely on iOS too).
> - Safety: nothing says forecasts can be wrong, and missing rain, snow or wind data can show as green.
>
> Baran, 2026-12-28: "yes, fix the five bugs on a new branch"

## Track
M: bug fixes in several files and user flows. No new dependency, no native code, no `app.json` change, no new data leaving the device. New texts in all 6 languages.

## Baseline
`lint PASS (no problems), typecheck PASS (no errors), test PASS (92 tests: 92 pass, 0 fail)` at `b38ffa4`.

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | manager (decision 1) | done | requirements.md |
| 3–4 Design and plan | manager (decision 1) | done | design.md |
| 5 Implementation | developer agent | done (rework 3) | implementation.md |
| 6 Testing | QA agent | done | test-report.md, checks.md |
| 7 Review | architect agent (decision 1) | approved at `a17e977`; rework 3 approved | review.md |
| 8 Documentation | manager (decision 1) | done | release.md |
| 9 Release readiness | manager | done | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | requirements.md: 15 ACs, each with its check; no blocking question | 2026-12-28 |
| G2 Design ready | PASS | design.md: files, order and verification per task; one writer | 2026-12-28 |
| G3 Implementation complete | PASS | implementation.md; diff read by the manager; lint, typecheck, 105 of 105 tests rerun by the manager | 2026-12-28 |
| G4 Automated checks pass | PASS | checks.md, after merging `origin/main` (`53aadf7`) | 2026-12-29 |
| G5 Acceptance verified | PASS for Android emulator; iOS open | test-report.md, build `a17e977`; key screenshots checked by the manager | 2026-12-29 |
| G6 Review clear | PASS | review.md: APPROVE at `a17e977`, no open finding | 2026-12-29 |
| G7 Docs updated | PASS | architecture.md, known-issues.md, release.md | 2026-12-29 |
| G8 Ready for review | PASS | release.md; push and pull request wait for a stakeholder | 2026-12-29 |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 to T-5 | as listed in design.md | developer agent, one call | done |

## Decisions
| # | Decision | By | Date | Recorded in decisions.md? |
| --- | --- | --- | --- | --- |
| 1 | The task runs from Baran's App Studio folder, which has its own agents. They take the roles of this repository's agents: developer, QA, and an architect as independent reviewer. The manager writes requirements, design and documentation, because the readiness check had already analysed and reproduced the bugs. No stage is skipped. | manager | 2026-12-28 | no, task only |
| 2 | A start or end more than 25 km from the nearest road counts as "no drivable road" | manager | 2026-12-28 | no, task only |
| 3 | The developer's additions beyond the design are accepted: the arrival target is remembered after a suggestion is applied; two extra texts for incomplete data (`result.partial`, `planner.noneIncomplete`) | manager | 2026-12-28 | no, task only |
| 4 | FR-3 and AC-6 narrowed after review: the city moves ahead only of the province it lies in. The error was in the requirement; the code followed it. Checked by the manager with 10 live searches | manager | 2026-12-28 | no, task only |
| 5 | All three MINOR review findings are fixed now, because they concern late arrival and missing data, two of the five bugs | manager | 2026-12-28 | no, task only |

## Risks and blockers
- iOS cannot be built or run on this machine.
- PR #12 (theme) restyles the result screen and both widgets and will meet these changes when it is implemented.

## Open questions
| # | Question | Blocking? | Asked | Answer |
| --- | --- | --- | --- | --- |
| 1 | Wording of the safety notice, the guide text and the new widget text (requirements.md, FR-5) | no; before release | 2026-12-28 | |
| 2 | Translations in es, fr, hi and zh are machine-made, as before (KI-7) | no; before release | 2026-12-28 | |

## Stakeholder feedback
| Date | From | Feedback (verbatim) | Evaluation | Routed to |
| --- | --- | --- | --- | --- |
| 2026-12-29 | balmonderb (PR #14) | "on iPhone, 💡 after "Use this time" could still offer a late departure, because Apple's travel time changes with the hour." | accepted: it is one of the five bugs | stage 5, rework 3 |
| 2026-12-29 | balmonderb (PR #14) | "`persistentScrollbar` is Android only, so with large text nothing on iPhone shows that a step continues below" | small, but needs an iPhone check; not in this PR | KI-22 |
| 2026-12-29 | balmonderb (PR #14) | "the Spanish all-good widget text may be cut off on the smallest iPhones. Estimated, not seen." | needs a look on a small iPhone; not in this PR | KI-23 |

## Activity log
- 2026-12-28 manager: task created on branch `fix/pre-release-bugs` from `b38ffa4` (track M). Bugs 1 to 4 were seen on an Android 17 emulator or in live service answers, bug 5 in the code.
- 2026-12-28 manager: requirements and design written. G1 and G2 PASS.
- 2026-12-28 developer: T-1 to T-5 implemented, 13 new tests. Cause of the widget error found: the build step that embeds the empty state does not resolve `@/` imports.
- 2026-12-28 manager: diff read, gates rerun. G3 PASS. Review and Android retest started.
- 2026-12-28 architect: review of `823742b`: CHANGES REQUIRED (1 MAJOR, 3 MINOR).
- 2026-12-28 manager: MAJOR finding confirmed with live searches. Requirement corrected, rework 1 sent to the developer.
- 2026-12-28 developer: rework 1 done, all four findings fixed, 108 tests.
- 2026-12-28 manager: diff read, gates rerun (108 of 108), `searchPlaces` run on 12 live searches: city first for Manisa, Izmir, Aydın (tr), New York and Hatay; state first for California, Ohio, Washington and Victoria. With `lang=en` the service sends no city for "Aydın", so the province stays first, marked as a region.
- 2026-12-29 architect: re-review: APPROVE at `7be5ebf`. New MINOR: a result between a province and its city would come first (`places.ts:59`, fix in review.md).
- 2026-12-29 manager: work paused at Baran's request. QA was stopped before it wrote test-report.md. From its screenshots of the `823742b` build (Android 17 emulator), read by the manager: the widget shows "Plan a trip" on a fresh install and after an update from the old build, and shows the trip after planning. The guide step "Read the forecast" fits on a small screen at normal text size (French seen). At the largest text size the French text runs under the buttons and the icon covers the step number.
- 2026-12-29 developer: work resumed. Rework 2: guide text scrolls when it does not fit; the city moves ahead of its province.
- 2026-12-29 manager: diff read, gates rerun (108 of 108). New APK, review of rework 2 and the rest of the device test started.
- 2026-12-29 architect: APPROVE at `a17e977`.
- 2026-12-29 QA: all five fixes confirmed on the Android 17 emulator. Four MINOR findings, none looks new; recorded as KI-18 to KI-20, the language menu one is KI-17.
- 2026-12-29 manager: `origin/main` (PR #13) merged into the branch without conflicts. The tested build does not contain PR #13, which changes only `app-header.tsx`. Documentation and final checks done.
- 2026-12-29 balmonderb: all iOS checks pass on a simulator (iOS 27.2) and a real iPhone 17 Pro (iOS 27.3.1), without VoiceOver in the guide. Three small findings (see Stakeholder feedback).
- 2026-12-29 developer: rework 3 done, two new tests that fail without the fix, 110 tests.
- 2026-12-29 architect: rework 3 APPROVE. In a simulation with hourly travel times, no offer arrived later than the first plan. Wording of the remaining limit corrected.

## Remaining manual steps
- [ ] iOS device checks (test-report.md)
- [ ] Android device checks (test-report.md)
- [ ] Push branch and open pull request (stakeholder decides)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
Two rework loops. The first came from the requirement: "city before province" did not say that the city must lie in the province, so "California" went wrong. Ten live searches before writing the rule would have shown it. The second came from a longer text on a screen that did not scroll; the design should have checked that.
