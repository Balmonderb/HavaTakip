---
id: YYYY-MM-DD-slug
title: Short title
type: feature | bug | refactor | dependency | config | docs
track: S | M | L | D
stage: 1 intake
status: active
branch: feature/slug
base: main
requested_by: Baran | balmonderb
created: YYYY-MM-DD
updated: YYYY-MM-DD
---

# <title>

## Objective
One or two sentences: the outcome and why it matters.

## Request
> Verbatim request, with who asked and when.

## Track
<S|M|L|D> — why. Stages skipped and why (track S/D only).

## Baseline
Automated checks on the base before any change: `<summary line from run-gates>` at `<commit>`.

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | requirements-analyst | – | requirements.md |
| 3–4 Design and plan | mobile-architect | – | design.md |
| 5 Implementation | software-developer | – | implementation.md |
| 6 Testing | qa-engineer | – | test-report.md, checks.md |
| 7 Review | code-reviewer | – | review.md |
| 8 Documentation | docs-release-engineer | – | release.md |
| 9 Release readiness | docs-release-engineer, manager | – | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | – | | |
| G2 Design ready | – | | |
| G3 Implementation complete | – | | |
| G4 Automated checks pass | – | | |
| G5 Acceptance verified | – | | |
| G6 Review clear | – | | |
| G7 Docs updated | – | | |
| G8 Ready for review | – | | |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |

## Decisions
| # | Decision | By | Date | Recorded in decisions.md? |
| --- | --- | --- | --- | --- |

## Risks and blockers
- None yet.

## Open questions
| # | Question | Blocking? | Asked | Answer |
| --- | --- | --- | --- | --- |

## Stakeholder feedback
| Date | From | Feedback (verbatim) | Evaluation | Routed to |
| --- | --- | --- | --- | --- |

## Activity log
- YYYY-MM-DD manager: task created on branch `<branch>` (track <X>).

## Remaining manual steps
- [ ] iOS device checks (test-report.md)
- [ ] Android device checks (test-report.md)
- [ ] Push branch and open pull request (stakeholder decides)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
Filled in at stage 9: gate failures and their causes, rework loops, misunderstandings, unnecessary agent calls, what to improve.
