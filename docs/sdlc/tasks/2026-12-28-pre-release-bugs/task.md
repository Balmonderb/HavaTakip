---
id: 2026-12-28-pre-release-bugs
title: Fix five bugs found in the store readiness check
type: bug
track: M
stage: 6 testing
status: active
branch: fix/pre-release-bugs
base: main
requested_by: Baran
created: 2026-12-28
updated: 2026-12-28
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
| 5 Implementation | developer agent | done | implementation.md |
| 6 Testing | QA agent | active | test-report.md, checks.md |
| 7 Review | architect agent (decision 1) | active | review.md |
| 8 Documentation | manager (decision 1) | – | release.md |
| 9 Release readiness | manager | – | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | requirements.md: 15 ACs, each with its check; no blocking question | 2026-12-28 |
| G2 Design ready | PASS | design.md: files, order and verification per task; one writer | 2026-12-28 |
| G3 Implementation complete | PASS | implementation.md; diff read by the manager; lint, typecheck, 105 of 105 tests rerun by the manager | 2026-12-28 |
| G4 Automated checks pass | – | | |
| G5 Acceptance verified | – | | |
| G6 Review clear | – | | |
| G7 Docs updated | – | | |
| G8 Ready for review | – | | |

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

## Activity log
- 2026-12-28 manager: task created on branch `fix/pre-release-bugs` from `b38ffa4` (track M). Bugs 1 to 4 were seen on an Android 17 emulator or in live service answers, bug 5 in the code.
- 2026-12-28 manager: requirements and design written. G1 and G2 PASS.
- 2026-12-28 developer: T-1 to T-5 implemented, 13 new tests. Cause of the widget error found: the build step that embeds the empty state does not resolve `@/` imports.
- 2026-12-28 manager: diff read, gates rerun. G3 PASS. Review and Android retest started.

## Remaining manual steps
- [ ] iOS device checks (test-report.md)
- [ ] Android device checks (test-report.md)
- [ ] Push branch and open pull request (stakeholder decides)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
Filled in at stage 9.
