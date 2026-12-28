---
id: 2026-12-28-language-menu-voiceover
title: Language menu readable by screen readers
type: bug
track: S
stage: 5 implementation
status: active
branch: fix/language-menu-voiceover
base: main
requested_by: balmonderb
created: 2026-12-28
updated: 2026-12-28
---

# Language menu readable by screen readers

## Objective
People who use VoiceOver can open the language menu and choose a language. Today iOS exposes the whole open menu as one "Kapat" element (KI-16).

## Request
balmonderb, 2026-12-28:
> yes, make both changes, reply to Baran, then start iOS fixes

"iOS fixes" are KI-15 (text size) and KI-16 (language menu). Both were found in the PR #11 checks, and Baran agreed to fix them separately after the merge.

## Track
S — one component, clear cause, no new dependency, text, screen or flow. Design is skipped: the menu moves out of the pressable backdrop and becomes its sibling; nothing else changes. The manager does QA.

KI-15 is a separate task: its fix changes D-012, which needs stakeholder approval.

## Acceptance criteria
| # | Criterion | How |
| --- | --- | --- |
| AC-1 | Given the open language menu, then the accessibility tree has one element for each of the 6 languages and a separate "Kapat" element | manual-ios (simulator), manual-android |
| AC-2 | When a language is tapped, then the menu closes and the app's texts are in that language | manual-ios, manual-android, manual-web |
| AC-3 | When the area outside the menu is tapped, then the menu closes and the language does not change | manual-ios, manual-android, manual-web |
| AC-4 | The menu looks the same as before, in light and dark mode | manual-ios, manual-android, manual-web |
| AC-5 | The Modal keeps `key={scale}` on Android and `onShow={useModalStatusBar()}` (D-012) | review |

## Baseline
Automated checks on the base before any change: lint PASS, typecheck PASS, test PASS (92 tests: 92 pass, 0 fail), overall PASS at `b38ffa4`.

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | manager | done | task.md |
| 3–4 Design and plan | – | skipped (track S) | – |
| 5 Implementation | software-developer | in progress | implementation.md |
| 6 Testing | manager | – | task.md, checks.md |
| 7 Review | code-reviewer | – | review.md |
| 8 Documentation | docs-release-engineer | – | release.md |
| 9 Release readiness | docs-release-engineer, manager | – | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | AC-1 to AC-5, no open question | 2026-12-28 |
| G2 Design ready | skipped | track S | 2026-12-28 |
| G3 Implementation complete | – | | |
| G4 Automated checks pass | – | | |
| G5 Acceptance verified | – | | |
| G6 Review clear | – | | |
| G7 Docs updated | – | | |
| G8 Ready for review | – | | |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 | `src/components/app-header.tsx` | software-developer | in progress |

## Activity log
- 2026-12-28 manager: task created on branch `fix/language-menu-voiceover` (track S).

## Remaining manual steps
- [ ] VoiceOver on a real iPhone
- [ ] Android: TalkBack and touch
- [ ] Web: open, choose, close
- [ ] Push branch and open pull request (stakeholder decides)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
Filled in at stage 9.
