# Review — 2026-12-29-three-languages
- Agent: code-reviewer · Stage: 7 Review · Status: complete
- Inputs read: `git diff origin/main..HEAD` at `1eeb7cb`; task.md, implementation.md; `use-language.tsx`, `app-header.tsx`, `places.ts`, `feedback-button.tsx`, `index.tsx`, the widget files, `app.json`
- Date: 2026-12-29

## Summary
Removes the French, Hindi and Chinese texts and their entries; the type, the menu and the fallback follow from `LANGUAGES`. By code reading and automated checks it is safe to merge once the device checks of AC-3 and AC-4 and the documents of AC-5 are done.

## Verdict
APPROVE (no BLOCKER or MAJOR)

## Blockers
None

## Detailed Findings
None.

## Acceptance criteria
| AC | Result | Evidence |
| --- | --- | --- |
| AC-1 | Met | `src/lib/strings.ts:5-9`; test at `tests/features.test.ts:71` checks codes, order and rejection |
| AC-2 | Met | Searches of `src`, `tests`, `modules`, `app.json` and `app.config.js` found only the codes in the rejection test (`tests/features.test.ts:76`). No native language list exists in `app.json`. |
| AC-3 | Code correct, device check open | See below |
| AC-4 | Code correct, device check open | The menu maps over `LANGUAGES` and has no fixed height (`src/components/app-header.tsx:108`), so no gap is expected. KI-17 (box too short at the largest text) may still apply to three rows. |
| AC-5 | Partly, rest is stage 8 | The requirements-analyst line is right. Still old: `README.md:95`, `docs/knowledge/architecture.md` (`strings.ts` row), D-005, KI-17, KI-19 |

**Tests for the kept languages:** not weaker. The Spanish guide pattern is the same, the loops over all languages remain, and the exact date is now checked for tr, en and es. The made-up month-first locale replaces what Chinese proved.

**Saved or phone language that is no longer supported:**
- App: the state starts with the first supported phone language or `en`, and an unknown saved value is ignored (`src/hooks/use-language.tsx:20-32`). `STRINGS[language]` is therefore never undefined. Choosing a language overwrites the old value.
- Place search: uses the resolved language (`src/lib/places.ts:82`). Someone who falls back to English now gets English place names instead of local ones, as any English user does.
- Feedback: sends no language; only its texts change.
- Widget: receives finished text. A trip already on the widget keeps its old-language text until the next forecast is opened. This is how every language change already works, and nothing crashes. The empty widget is Turkish and English, unchanged.

## Automated checks
Run by the reviewer at `1eeb7cb`: `npm test` 111 pass, 0 fail; `npm run typecheck` no errors; `npm run lint` no problems.

## Security Review
No security-relevant change: no new dependency, permission, key, request or stored data. The saved language is still validated with `isLanguage` before use.

## Re-review: AC-4 fix
Commit range: `1eeb7cb..451cccf`, `src` and `tests` only (one file: `src/components/app-header.tsx`). Date: 2026-12-29.

**Verdict: APPROVE** by code reading and automated checks. AC-4 still depends on the device checks, which the reviewer did not run.

**Findings:** none.

| Checked | Result |
| --- | --- |
| Cause and fix | `flex: 1` gave the name a zero base width, so it did not count in the menu's own width. `flexGrow: 1, flexShrink: 1` counts it, and still lets it shrink beside the flag and the check mark (`app-header.tsx:179`). |
| Narrow phones | `maxWidth` leaves 16 on both sides and follows the window width (`app-header.tsx:108`). A name that does not fit gets smaller instead of breaking. |
| Normal-size look, iOS | React Native does not scale a text that already fits (`NSTextStorage+FontScaling.m`). `minWidth` 180 is unchanged. |
| Normal-size look, Android | React Native searches for the size even when the text fits, and rounding can make it slightly smaller. Repeating that calculation for common screen densities gave the same size or at most about 4% smaller. Not a finding. |
| VoiceOver and TalkBack | The menu is still a sibling of the backdrop. Roles, selected state, labels and `onAccessibilityTap` are unchanged. |
| Side effects | The styles are used only in this menu. On web the name is cut with "…" instead of getting smaller, because react-native-web does not support `adjustsFontSizeToFit`; web is not a release target. |

At the largest iOS text size on a very narrow phone, the selected "Español" can be smaller than the other names, because the check mark takes space. It should stay readable (calculated in implementation.md, not seen).

Automated checks, run by the reviewer at `451cccf` with uncommitted documentation changes: `npm test` 111 pass, 0 fail; `npm run typecheck` no errors; `npm run lint` no problems. No test covers the menu's layout.

Security: no security-relevant change, only layout.

## Assumptions
None.
## Risks and open questions
- **non-blocking**: the fallback in `use-language.tsx` has no automated test, so AC-3 rests on the device checks.
## Knowledge updates proposed
None beyond AC-5.
## Handoff notes
- Device checks were not run by the reviewer: MANUAL.
- KI-19 can be closed (French only). KI-17 should be closed only after the fixed menu is checked at the largest text sizes on iOS and Android; until then its text should name the fix in `451cccf`.
