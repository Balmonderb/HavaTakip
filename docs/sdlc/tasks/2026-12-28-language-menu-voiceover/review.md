# Review — 2026-12-28-language-menu-voiceover
- Agent: code-reviewer · Stage: 7 Review · Status: complete
- Inputs read: task.md, implementation.md, checks.md, diff `b38ffa4..a847717`, D-012, KI-16, React Native 0.88.2 and react-native-web 0.21.4 source in `node_modules`
- Date: 2026-12-28

## Summary
The language menu moves out of the pressable backdrop and becomes its sibling, drawn after it. This removes the cause of KI-16, and touch, layering and layout stay correct on all three platforms. Safe to merge once the manual checks pass, with one VoiceOver case to check on a small iPhone.

## Verdict
APPROVE (no BLOCKER or MAJOR). Based on reading the source; nothing was run on a device, simulator or browser.

## Blockers
None

## Detailed Findings

**[MINOR] src/components/app-header.tsx:94 - Activating "Kapat" with VoiceOver may choose a language on small iPhones**
Problem: `Pressable` gives iOS no accessibility tap handler, so `accessibilityActivate` returns NO (`RCTViewComponentView.mm:1676`) and iOS falls back to a simulated touch, by default at the centre of the element. The backdrop fills the screen, and the menu is above it. On a 375x667 iPhone (SE) at the default text size, the calculated menu area is about x 179–359, y 72–344, and the screen centre is (187.5, 333.5): the last item, 中文. Very large text sizes can bring the menu to the centre on bigger iPhones too. "Kapat" would then change the language. The old nested layout had the same overlap, so this is not a regression, but it affects the users this task is for.
Verify: on an iPhone SE simulator, activate "Kapat" with Accessibility Inspector, or use VoiceOver on a device. The simulated touch is UIKit behaviour and was not observed. If confirmed, fix it in this task.
Fix: handle the activation directly; React Native supports `onAccessibilityTap` on iOS and `Pressable` passes it to its `View`.

```suggestion
<Pressable
  accessibilityLabel={t.feedback.close}
  style={styles.backdrop}
  onPress={() => setMenuOpen(false)}
  // iOS ekran okuyucusu ogenin ortasina dokunur; orada menu olabilir.
  onAccessibilityTap={() => setMenuOpen(false)}
/>
```

**[NIT] src/components/app-header.tsx:94 - "Kapat" has no button role**
Problem: the backdrop is now its own element, but screen readers are not told it is a button. The missing role predates this change.
Fix: add `accessibilityRole="button"`.

## What was checked
- **Layout**: the menu's absolute position is now relative to the Modal's container instead of the backdrop. The backdrop has `flex: 1` and no padding, so both have the same area and the menu stays in place (`Modal.js`, `AppContainer-dev.js`, web `ModalContent.js`).
- **Touch and layering**: the menu is the later sibling, so it is drawn on top and gets touches first on iOS (`betterHitTest`), Android (`TouchTargetHelper.kt`, last child first) and web (same `zIndex`, later in the DOM).
- **Screen readers**: the backdrop is still an accessible element but no longer an ancestor of the items, so it no longer hides them on iOS. Each item is its own accessible `Pressable`.
- **Behaviour change**: a tap on the menu's 4 pt top or bottom padding no longer closes it. This is acceptable: it is inside the menu, so AC-3 is not affected.

| Criterion | Review result |
| --- | --- |
| AC-1 to AC-4 | Supported by the code; manual checks still needed |
| AC-5 | Met: `key` (Android `scale`) and `onShow` are unchanged (`app-header.tsx:86`, `:89`), D-012 respected |

Nothing unrequested was added. No automated test is expected: the repo has no component render tests.

## Security Review
No security-relevant change: no new input, network call, storage, permission, dependency or configuration.

## Assumptions
- Menu coordinates in the MINOR finding assume a 20 pt top inset, the 180 pt minimum width and 44 pt rows.
## Risks and open questions
- **non-blocking**: whether "Kapat" chooses a language on a small iPhone (MINOR finding).
## Knowledge updates proposed
- `docs/knowledge/known-issues.md`: close KI-16 after AC-1 is verified; log the MINOR finding if it is not fixed or ruled out.
## Handoff notes
- Add to the manual iOS checks: activate "Kapat" on an iPhone SE size, and once with a very large text size.

## Re-review — 2026-12-28 (`a847717..f6775e9`, `src` only)
**Verdict: APPROVE.** Both findings are fixed in the code; no new findings. Checked in the source and with a server-side render of the backdrop; not run on a device, simulator or browser.

| Finding | Result |
| --- | --- |
| [MINOR] "Kapat" may choose a language on small iPhones | Resolved in code: with `onAccessibilityTap` set, `accessibilityActivate` sends that event and returns YES, so iOS has no reason to simulate a touch at the centre. Confirm once on an iPhone SE size. |
| [NIT] No button role | Resolved: `accessibilityRole="button"` added. |

- **No double call**: a normal touch goes through the responder system to `onPress`; `onAccessibilityTap` is sent only from `accessibilityActivate`. Android has no such event, so TalkBack still uses the click path to `onPress`. A second call would be harmless anyway: both only run `setMenuOpen(false)`.
- **Web styles**: the backdrop renders as `<button type="button" aria-label="Kapat">`. react-native-web's base class resets its background, border, padding and margin, and `flex: 1` is kept, so it stays invisible and fills the screen. `onAccessibilityTap` is not passed to the DOM.
- **Web focus and keyboard**: it had `tabindex="0"` before too, so the focus order is unchanged and it still gets the first focus when the menu opens. Enter and Space call `onPress` once: react-native-web skips its own keyboard call for a native `<button>` and relies on the browser's click.
