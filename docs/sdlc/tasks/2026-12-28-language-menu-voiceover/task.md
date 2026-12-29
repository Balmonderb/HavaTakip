---
id: 2026-12-28-language-menu-voiceover
title: Language menu readable by screen readers
type: bug
track: S
stage: 9 release readiness
status: ready-for-review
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
| 5 Implementation | software-developer | done | implementation.md |
| 6 Testing | manager | done | task.md, checks.md |
| 7 Review | code-reviewer | done | review.md |
| 8 Documentation | docs-release-engineer | done | release.md |
| 9 Release readiness | docs-release-engineer, manager | done | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | AC-1 to AC-5, no open question | 2026-12-28 |
| G2 Design ready | skipped | track S | 2026-12-28 |
| G3 Implementation complete | PASS | implementation.md; only `src/components/app-header.tsx` changed | 2026-12-28 |
| G4 Automated checks pass | PASS | checks.md at `7ae504c` | 2026-12-28 |
| G5 Acceptance verified | PASS; VoiceOver check before merging waived by balmonderb | "Test evidence" below; the open device checks are under "Remaining manual steps" | 2026-12-28 |
| G6 Review clear | PASS | review.md: APPROVE; 1 MINOR and 1 NIT fixed in `f6775e9` and re-reviewed | 2026-12-28 |
| G7 Docs updated | PASS | KI-16 kept until the VoiceOver check, KI-17 added, backdrop rule in architecture.md, release.md | 2026-12-28 |
| G8 Ready for review | PASS | G1 and G3 to G7 PASS, G2 skipped (track S); checks.md; pull request text in release.md | 2026-12-28 |

## Test evidence
XCUITest on the iPhone 18 Pro simulator (iOS 27.2), development build, the same test before the fix (`b38ffa4`) and after it (`f6775e9`). The test is not in the repository.

| AC | Before | After |
| --- | --- | --- |
| AC-1 | no language in the accessibility tree, only "Kapat" | all 6 languages, and "Kapat" as a separate button |
| AC-2 | not reachable by the test | English chosen: menu closed, texts in English; then back to Turkish |
| AC-3 | closes, language unchanged | closes, language unchanged |
| AC-4 | screenshots, light and dark | same position and look (screenshots of `a847717`, compared by eye) |
| AC-5 | – | review.md |

Later checks by Baran on `af56870`, posted in PR #13:
- **Web** (Chromium, light and dark, three window sizes): AC-1 to AC-4 pass; no pixel differences from `main`.
- **Android 14 emulator** (release build, touch and TalkBack, also on 375 × 667 and at text size 2.0): AC-1 to AC-4 pass. The menu box is too short at the largest text sizes, also before this change (KI-17).

Not tested: VoiceOver itself, activating "Kapat" on an iPhone SE size, a physical Android phone. On iOS, that "Kapat" cannot land on a language is confirmed in the React Native source only.

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 | `src/components/app-header.tsx` | software-developer | done |

## Activity log
- 2026-12-28 manager: task created on branch `fix/language-menu-voiceover` (track S).
- 2026-12-28 software-developer: T-1 done, committed as `a847717`.
- 2026-12-28 code-reviewer: APPROVE with 1 MINOR (VoiceOver "Kapat" could land on a language on small iPhones) and 1 NIT; both fixed in `f6775e9`, re-review APPROVE.
- 2026-12-28 manager: simulator test before and after the fix; G3 to G6 PASS.
- 2026-12-28 docs-release-engineer: docs and release.md written. Manager read the diff; ready for review.
- 2026-12-28 Baran: web and Android checks pass; asked to keep KI-16, correct the `checks.md` commit and record the menu size problem. Done by the manager.
- 2026-12-28 balmonderb: "Merge it", after being told that the VoiceOver check was still open. AGENTS.md rule 7 asks for the iOS check before merging, so this is recorded as a waiver; no reason was given. The check stays open as KI-16.
- 2026-12-29 balmonderb: VoiceOver check on an iPhone 17 Pro, iOS 27.3.1, build `4430309`: OK. The 6 languages are read one by one, choosing works, and "Kapat" closes the menu without changing the language. KI-16 removed. The iPhone SE size was not tried.

## Remaining manual steps
- [x] VoiceOver on a real iPhone (balmonderb, 2026-12-29, iPhone 17 Pro, iOS 27.3.1): open the menu, swipe through the 6 languages, choose one; open it again and activate "Kapat"
- [ ] "Kapat" with VoiceOver on an iPhone SE size: the language must not change
- [x] Android: TalkBack and touch (Baran, Android 14 emulator)
- [x] Web: open, choose, close (Baran)
- [x] Push branch and open pull request (PR #13)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
One rework loop, from the review: a full-screen pressable is activated at its centre by VoiceOver, which the plan did not consider. The simulator test cannot show this, only VoiceOver can.
