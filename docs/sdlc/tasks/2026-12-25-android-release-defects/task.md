---
id: 2026-12-25-android-release-defects
title: Fix the Android defects found in the Play readiness assessment
type: bug
track: L
stage: 6 testing
status: active
branch: fix/android-release-defects
base: main
requested_by: Baran
created: 2026-12-25
updated: 2026-12-25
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
| 6 Testing | manager (decision 2) | – | test-report.md, checks.md |
| 7 Review | code-reviewer | in progress | review.md |
| 8 Documentation | manager (decision 2) | – | release.md |
| 9 Release readiness | manager (decision 2) | – | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | 25 testable ACs, no blocking question. Baran approved the five defects and the fixes the report describes, before this document was written; it adds nothing beyond them (the error boundary, FR-6, is in the report's actions for A10). | 2026-12-25 |
| G2 Design ready | PASS | design.md: files, order and verification per task; the native change is the one Baran approved (decision 1) | 2026-12-25 |
| G3 Implementation complete | PASS | implementation.md; changed files match the plan; 87 of 87 tests | 2026-12-25 |
| G4 Automated checks pass | – | | |
| G5 Acceptance verified | – | | |
| G6 Review clear | – | | |
| G7 Docs updated | – | | |
| G8 Ready for review | – | | |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 to T-7 | as listed in design.md | software-developer, one call | done |

## Decisions
| # | Decision | By | Date | Recorded in decisions.md? |
| --- | --- | --- | --- | --- |
| 1 | Fix these five defects, including the font size problem, whose fix the report describes as `fontScale\|density` in `configChanges` through a config plugin | Baran | 2026-12-25 | no, task only |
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

## Activity log
- 2026-12-25 manager: task created on branch `fix/android-release-defects` (track L).
- 2026-12-25 manager: G1 PASS. Baran did not review requirements.md itself; the closing report lists its additions (error boundary on the result screen, year 2100 limit).

## Remaining manual steps
- [ ] iOS device checks (test-report.md)
- [ ] Push branch and open pull request (stakeholder decides)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
