# Release — 2026-12-28-language-menu-voiceover
- Agent: docs-release-engineer · Stage: 8–9 Documentation and release readiness · Status: complete
- Inputs read: task.md, implementation.md, review.md, checks.md, diff `b38ffa4..f6775e9`, docs/knowledge/
- Date: 2026-12-28

## Documentation updated
| File | What changed |
| --- | --- |
| `docs/knowledge/known-issues.md` | KI-16 removed: the file's rule is to remove an entry in the task that fixes it. |
| `docs/knowledge/architecture.md` | One-line rule under "Platform matrix": a modal's pressable backdrop is a sibling behind its content, never its parent. |

README and decisions.md: no change; setup, features and decisions stay the same.

## Release notes
**Türkçe**
- iPhone'da dil menüsündeki 6 dil artık ekran okuyuculara ayrı ayrı sunuluyor.
- Menüyü kapatan "Kapat" artık ayrı bir düğme.

**English**
- On iPhone, the 6 languages in the language menu are now exposed to screen readers one by one.
- "Close", which closes the menu, is now a separate button.

## Pull request description
Title: **Let screen readers reach the language menu items**

```markdown
## What changed

On iOS, the open language menu appeared to screen readers as one "Kapat" (Close) element, without the languages. The menu was inside the pressable area that closes it.

- The menu is now next to that area instead of inside it, so each language is its own element.
- "Kapat" is now announced as a button. On iOS, activating it with a screen reader closes the menu directly, so it should not select a language by accident on a small screen.
- Small side effect: tapping the thin padding at the top or bottom edge of the menu no longer closes it.

Only `src/components/app-header.tsx` changed in the app. No new dependency, text or native change.

**Tested:** on the iPhone 18 Pro simulator (iOS 27.2), through the accessibility tree and touch. All 6 languages and "Kapat" are separate elements, choosing a language works, and tapping outside closes the menu.
**Not tested:** VoiceOver itself, a small iPhone, Android and web.

Task record: `docs/sdlc/tasks/2026-12-28-language-menu-voiceover/`

## Checks

92 tests: 92 pass, 0 fail (`checks.md` in the task record)

- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test`

## Verify on each platform

**iOS**
- [ ] VoiceOver on a real iPhone: open the language menu, swipe through the 6 languages and choose one. The menu closes and the texts change.
- [ ] VoiceOver: open the menu again and activate "Kapat". The menu closes and the language stays the same.
- [ ] Repeat the "Kapat" check on an iPhone SE size, and once with very large text.

**Android**
- [ ] Touch: choose a language. The menu closes and the texts change.
- [ ] Touch: open the menu and tap outside it. It closes and the language stays the same.
- [ ] TalkBack: the 6 languages and "Kapat" are read separately. Choosing a language works, and "Kapat" closes the menu without changing the language.
- [ ] The menu looks the same as before in light and dark mode.

**Web (if touched)**
- [ ] Choose a language: the menu closes and the texts change.
- [ ] Click outside the menu: it closes and the language stays the same.
- [ ] The menu looks the same as before in light and dark mode, and the area around it has no visible button style.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

## Release readiness
| Gate | Status | Evidence |
| --- | --- | --- |
| G1 Requirements ready | PASS | task.md, AC-1 to AC-5 |
| G2 Design ready | skipped | track S (task.md) |
| G3 Implementation complete | PASS | implementation.md |
| G4 Automated checks pass | PASS | checks.md at `f6775e9` |
| G5 Acceptance verified | PASS in task.md | iOS simulator only; Android, web and VoiceOver are open. AC-4 screenshots are from `a847717`, before the final commit. |
| G6 Review clear | PASS | review.md, re-review APPROVE |
| G7 Docs updated | not recorded yet | for the manager; this file |
| G8 Ready for review | not recorded yet | for the manager |

`app.json` `version` (1.0.0): no change, no store release is being prepared.

Final automated checks, with the documentation changes included:

## Automated checks

- Commit: `f6775e9` on `fix/language-menu-voiceover`
- Uncommitted changes: 2 uncommitted file(s) included: docs/knowledge/architecture.md, docs/knowledge/known-issues.md
- Run at: 2026-12-28T12:42:35.408Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 0.6s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.5s | 92 tests: 92 pass, 0 fail |

**Overall: PASS**

## Manual steps remaining
- [ ] Commit the documentation and task record.
- [ ] Push the branch and open the pull request.
- [ ] Do the iOS, Android and web checks in the pull request text.
- [ ] Merge into `main` after the device checks.

## Assumptions
None.
## Risks and open questions
- **non-blocking**: KI-16 is removed on accessibility tree evidence. If VoiceOver still cannot reach the languages, add a new entry.
## Knowledge updates proposed
None beyond the updates above.
## Handoff notes
- Record G7 and G8 in task.md.
- The final check run was not saved to checks.md, so the clean run on `f6775e9` that G4 cites stays in place.
