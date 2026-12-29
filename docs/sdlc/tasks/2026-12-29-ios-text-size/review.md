# Review — 2026-12-29-ios-text-size
- Agent: code-reviewer · Stage: 7 Review · Status: complete
- Inputs read: task.md, implementation.md, D-012, KI-15, diff `53aadf7..7cf9f46`, `src/app/_layout.tsx`, the screens and windows using `ThemedText`, React Native 0.88.2 and react-native-maps 1.29.11 source
- Date: 2026-12-29

## Summary
The text size fix that Android already uses now runs on iOS too; the only logic change is one platform condition. The React Native source supports it, and no blocking problem was found. One minor point about map labels needs a look on the simulator.

## Verdict
APPROVE

This covers the code only. AC-1 to AC-6 still need their device checks, and Baran asked for the VoiceOver and feedback window checks before merging.

## Blockers
None

## Detailed Findings

**[MINOR] src/components/route-map.tsx:79 - Map labels may sit off their point after the text gets smaller (iOS)**

Problem: on iOS, `AIRMapMarker.m:421-433` (`layoutSubviews`) only enlarges the marker to fit its content; it never shrinks it. `RNMapsMarkerView.mm` does not pass React's layout to that view either. The label text now resizes while the map is open. After large text goes back to normal, the marker can therefore keep its large bounds with the smaller label in its top left corner. MapKit centers the bounds on the coordinate, so the label would appear up and to the left of its point until the map is opened again. This comes from reading the source and was not seen on a device.

Verify (AC-2): on the forecast screen, set the largest accessibility size, go back to normal, and compare the label positions with a fresh start.

Fix, only if confirmed: remount the whole marker on iOS, which gives it a new native view (`prepareForRecycle` drops the old one). Keep the key on the label text for Android.

```suggestion
key={Platform.OS === 'ios' ? `marker-${i}-${textSizeKey}` : `marker-${i}`}
```

## Questions from the assignment

| Question | Answer from the source |
| --- | --- |
| Is the measuring text hidden from VoiceOver? | Yes. `Text.js` passes `accessible: false` on iOS; `RCTParagraphComponentView.mm` then returns `NO` from `isAccessibilityElement` and an empty `accessibilityElements`. An accessible parent could still read it as part of its own label, but neither `_layout.tsx` nor Expo Router's safe area provider is one. Not tried with VoiceOver. |
| Does `onLayout` fire when the text size changes? | Yes. `RCTFabricSurface.mm` listens for the system notification and lays out the surface again with the new multiplier. `YogaLayoutableShadowNode.cpp:493-503` marks text for re-measuring (`enableFontScaleChangesUpdatingLayout` is on by default), and `onLayout` is sent when the frame differs. |
| Layout, touches, safe area? | No effect found. An absolute text takes no space in the layout. It is drawn before the app shell, which covers it with an opaque background. With opacity 0, `betterHitTest` returns nil, so it takes no touches. It does not touch the insets. |
| Is remounting the texts harmful? | Only `Text` elements are remounted. Inputs, buttons, list rows, windows and the map keep their state, so a typed message and the scroll offset should survive. VoiceOver may lose its place if it is on a plain text at that moment, which is acceptable for a rare settings change. For map markers, see the finding above. |
| Android and web? | Android runs the same code as before. Web still returns the children directly with the key at 0. |

## Compliance
- Matches the approved design and the file list in task.md; nothing unrequested was added.
- D-012 still says "on Android only", and KI-15 still says the fix was not tried on iOS. Baran's approval asks for both to be updated in this pull request (stage 8).
- No test covers the platform condition. That is acceptable for one line covered by the device checks.

## Checks run
- `npm test`: `ℹ pass 92`, `ℹ fail 0`
- `npx tsc --noEmit`: exit 0
- `npm run lint`: no problems printed
- Simulator, VoiceOver, Android and web build: not run (outside this assignment)

## Security Review
No security-relevant change: no new dependency, permission, network call, stored data, logging or configuration.

## Assumptions
None.
## Risks and open questions
- **non-blocking**: the map label position after shrinking the text (finding above).
- **non-blocking**: why texts inside the `Stack` keep their old size on iOS is still unknown, so recheck after React Native upgrades, as D-012 says.
## Knowledge updates proposed
- `docs/knowledge/decisions.md` D-012: the text key applies on iOS and Android; `key={scale}` on windows stays Android only.
- `docs/knowledge/known-issues.md` KI-15: remove once the iOS checks pass. If the map label problem is confirmed and not fixed here, add it as its own entry.
## Handoff notes
Add the map label check to AC-2 on the simulator before closing G5.

## Re-review — 2026-12-29
Scope: `git diff 7cf9f46 -- src` (commit `01e1932`, only `src/components/route-map.tsx`).

**Verdict: APPROVE.** No new findings.

- **[MINOR] Map labels may sit off their point: resolved.** On iOS the `Marker` key now contains the text size key, so each marker gets a new native view with fresh bounds. The manager confirmed the problem on the simulator and retested the fix there: labels sit on their points, the selected label stays highlighted and the panned map does not move. I did not repeat that check.
- **State:** the selection comes from the `selected` prop and the camera effect depends only on `points` and `selected`, so rebuilding the markers neither loses the selection nor moves the map.
- **Cost:** markers are rebuilt only when the text size changes.
- **Android and web:** the Android marker key is unchanged; web uses `route-map.web.tsx`, which this change does not touch.
- **Checks run at `01e1932`:** `npm test` `ℹ pass 92`, `ℹ fail 0`; `npx tsc --noEmit` exit 0; `npm run lint` printed no problems.
- **Security:** no security-relevant change; only a React key changed.
