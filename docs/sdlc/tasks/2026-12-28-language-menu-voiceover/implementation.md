# Implementation — 2026-12-28-language-menu-voiceover
- Agent: software-developer · Stage: 5 Implementation · Status: complete
- Inputs read: task.md, src/components/app-header.tsx, docs/knowledge/known-issues.md (KI-16), docs/knowledge/decisions.md (D-012)
- Date: 2026-12-28

## Summary
T-1: in the language Modal, the backdrop `Pressable` no longer wraps the menu. It is an empty sibling rendered before (behind) the menu `View`, so the accessible backdrop should no longer hide the menu items from iOS. Styles, roles, labels and handlers are unchanged; `key`, `onShow` and `onRequestClose` are untouched (AC-5). The Turkish comment says why they are siblings.

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/components/app-header.tsx` | Menu moved out of the backdrop; comment updated. The rest of the diff is indentation. | T-1 |

## Tests added or updated
None. The repo has no component render tests (`tests/render-hook.ts` covers hooks only) and `src/lib/` did not change.

## Deviations from the plan
None.

## Checks run
## Automated checks

- Commit: `b38ffa4` on `fix/language-menu-voiceover`
- Uncommitted changes: 1 uncommitted file(s) included: src/components/app-header.tsx
- Run at: 2026-12-28T12:37:18.571Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.4s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.5s | 92 tests: 92 pass, 0 fail |

**Overall: PASS**

## Platform notes
- All platforms: the menu's 4 pt top and bottom padding belongs to the menu, not the backdrop. A tap there used to reach the backdrop and close the menu; from the code, it should now do nothing.
- iOS, Android, web: AC-1 to AC-4 are MANUAL; nothing was run on a device, simulator or browser.

## Rework after review (2026-12-28)
Both findings in review.md are fixed, on the backdrop `Pressable` in `src/components/app-header.tsx` only:
- **MINOR**: `onAccessibilityTap` closes the menu, so on iOS activating "Kapat" no longer depends on a simulated touch at the screen centre. A Turkish comment gives the reason.
- **NIT**: `accessibilityRole="button"` added.
- **Web**: react-native-web drops `onAccessibilityTap` (not in its forwarded props), so it has no effect there. With the role, the backdrop renders as an HTML `<button type="button">` instead of a `div`; it has no children, so no buttons are nested. A static server render of the same `Pressable` props printed no warning; not run in a browser.
- **MANUAL**: activate "Kapat" on an iPhone SE size, and once with very large text; on web, check that an outside click still closes the menu.

Checks for the rework (the report under "Checks run" is from the first round):

- Commit: `a847717` on `fix/language-menu-voiceover`
- Uncommitted changes: 1 uncommitted file(s) included: src/components/app-header.tsx
- Run at: 2026-12-28T12:40:00.244Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.2s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.5s | 92 tests: 92 pass, 0 fail |

**Overall: PASS**

## Assumptions
None.
## Risks and open questions
- **non-blocking**: the accessibility result (AC-1) is expected from the structure, not yet observed.
## Knowledge updates proposed
- `docs/knowledge/known-issues.md`: close KI-16 once AC-1 is verified.
## Handoff notes
- Check that a tap outside still closes the menu (AC-3), and that the menu position is unchanged (AC-4).
