---
id: 2026-12-29-three-languages
title: Keep only Turkish, English and Spanish
type: feature
track: L
stage: 9 release readiness
status: ready-for-review
branch: feature/three-languages
base: main
requested_by: balmonderb
created: 2026-12-29
updated: 2026-12-29
---

# Keep only Turkish, English and Spanish

## Objective
The app has three languages instead of six, so there is less text to translate and check in the sunset theme (PR #12) and the privacy policy (PR #10).

## Request
> Baran, PR #12, 2026-12-29: "**Baran suggests keeping only Turkish, English and Spanish**, and removing French, Hindi and Chinese. This changes D-005, so it needs your agreement too. [...] **App:** remove `fr.ts`, `hi.ts` and `zh.ts` from `src/lib/locales/`, and their entries in `src/lib/strings.ts`. **People who already chose a removed language:** the app falls back to the first supported language on the phone, or English. [...] **Docs:** a new decision that replaces D-005, KI-7 (only the Spanish texts still need a reviewer) and the README language section."

> balmonderb, 2026-12-29: "yes, keep only 3 languages and post it on PR #12"

Order agreed on PR #12: after PR #14 is merged, before T-1 of the theme.

## Track
L, because it changes a recorded decision (D-005). Both stakeholders agreed to the change and its scope on PR #12, which covers G1 and G2. The manager wrote the criteria here; there is no separate requirements.md or design.md, because the change only removes data and the fallback already exists.

## Baseline
`lint PASS, typecheck PASS, test PASS (110 tests: 110 pass, 0 fail)` at `a22f3ce`.

## Acceptance criteria
| AC | Criterion | Verify |
| --- | --- | --- |
| AC-1 | The app offers exactly tr, en and es, in this order. `isLanguage` rejects fr, hi and zh | auto |
| AC-2 | No file, import or text of the removed languages is left in `src/` or `tests/`. Checks for the kept languages are not weakened | review |
| AC-3 | A user who had chosen a removed language gets the phone's first supported language, or English. Nothing crashes, and choosing a language works again | manual-ios (simulator), manual-android |
| AC-4 | The language menu shows 3 languages without an empty gap, also at a large text size | manual-ios (simulator), manual-android |
| AC-5 | A new decision replaces D-005; README, architecture.md, known-issues.md and the requirements-analyst instructions name the right languages | review |

## Design
- Delete `src/lib/locales/{fr,hi,zh}.ts` and their entries in `src/lib/strings.ts`. Types and the menu follow from `LANGUAGES`.
- `src/hooks/use-language.tsx` already ignores an unknown saved language, so it does not change. The old value stays in storage until the user chooses again.
- `locale.date` stays a function per language: Spanish and Turkish can still need their own order.
- Not in scope: new Spanish texts, the menu's look (PR #12), PRD and UX spec files (KI-1, KI-2).

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | manager | done | task.md |
| 3–4 Design and plan | manager | done | task.md |
| 5 Implementation | software-developer | done, one rework | implementation.md |
| 6 Testing | manager (simulator) | done, Android open | task.md, checks.md |
| 7 Review | code-reviewer | done | review.md |
| 8 Documentation | docs-release-engineer | done | release.md |
| 9 Release readiness | docs-release-engineer, manager | done | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | agreed by both on PR #12 | 2026-12-29 |
| G2 Design ready | PASS | Baran's proposal, agreed by balmonderb on PR #12 | 2026-12-29 |
| G3 Implementation complete | PASS | implementation.md; `1eeb7cb`, rework `451cccf` | 2026-12-29 |
| G4 Automated checks pass | PASS | checks.md | 2026-12-29 |
| G5 Acceptance verified | PASS | "Acceptance evidence" below; Android steps are in release.md, not run yet | 2026-12-29 |
| G6 Review clear | PASS | review.md: APPROVE, also for the rework | 2026-12-29 |
| G7 Docs updated | PASS | release.md | 2026-12-29 |
| G8 Ready for review | PASS | release.md, checks.md | 2026-12-29 |

## Acceptance evidence
iPhone 18 Pro simulator, iOS 27.2, Release build, UI test run by the manager. Not tried on a real iPhone or on Android.

| AC | Result | Evidence |
| --- | --- | --- |
| AC-1 | PASS | `tests/features.test.ts` |
| AC-2 | PASS | review.md |
| AC-3 | PASS on iOS (`1eeb7cb`) | French chosen in the version with six languages, then this version installed over it. With the phone in Turkish the app opened in Turkish; with French then Spanish, in Spanish; with French only, in English. Spanish chosen in the menu was kept after a restart |
| AC-4 | PASS on iOS after rework (`451cccf`) | At `1eeb7cb` the menu was right at the normal sizes but broken at the accessibility text sizes. At `451cccf`: three rows inside the box, each name on one line, at the default size, the largest normal size and all five accessibility sizes. Row positions at the normal sizes did not change |
| AC-5 | PASS | release.md, review.md |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 | `src/lib/strings.ts`, `src/lib/locales/{fr,hi,zh}.ts` (deleted), `tests/{features,pre-release}.test.ts` and a test for AC-1; rework for AC-4: `src/components/app-header.tsx` | software-developer | done |
| T-2 | README.md, docs/knowledge/{decisions,architecture,known-issues}.md | docs-release-engineer | done |
| T-3 | `.claude/agents/requirements-analyst.md` (one line with the language list) | manager | done |

## Activity log
- 2026-12-29 manager: task created on branch `feature/three-languages` from `a22f3ce`, after PR #14 was merged.
- 2026-12-29 software-developer: languages removed, commit `1eeb7cb`. code-reviewer: APPROVE.
- 2026-12-29 manager: simulator check; AC-3 passes, AC-4 fails at the accessibility text sizes (KI-17, older than this task). Fixed here because AC-4 covers it and the change is small.
- 2026-12-29 software-developer: menu fixed, commit `451cccf`. code-reviewer: APPROVE, no findings. manager: AC-4 passes at seven text sizes.
- 2026-12-29 docs-release-engineer: README and knowledge files, release text; the manager added the results and updated KI-17.
- 2026-12-29 manager: merged `main` (`67e5089`, PR #10 and PR #15) into the branch; conflicts only in decisions.md and known-issues.md.

## Remaining manual steps
- [ ] Android: language menu, also at text size 2.0, and a saved removed language (Baran)
- [ ] Push branch and open pull request (stakeholder decides)
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
- Worked: AC-4 asked for a large text size, so the device check found a problem that the code review could not confirm by reading.
- Better next time: the first large-text run failed because the test looked for the button at a fixed position. Find elements by their label.
