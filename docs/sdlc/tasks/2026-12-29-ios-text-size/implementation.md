# Implementation — 2026-12-29-ios-text-size
- Agent: software-developer · Stage: 5 Implementation · Status: complete
- Inputs read: task.md, D-012, KI-15, the T-1 files, `src/app/_layout.tsx`, React Native 0.88.2 source (files cited below)
- Date: 2026-12-29

## Summary
T-1: `TextSizeProvider` now runs on iOS as well as Android; only web returns its children directly. `ThemedText` and the map labels already use the key, so no other logic changed. Comments and one test name that said "Android" or "iOS stays 0" were corrected.

**Accessibility (AC-6), from reading the source:** `accessible={false}` is enough on iOS, so no prop was added.
- `Libraries/Text/Text.js` passes `accessible !== false` to the native text on iOS, so it receives `false`.
- `RCTParagraphComponentView.mm`: `isAccessibilityElement` always returns `NO`, and `accessibilityElements` returns an empty array when `accessible` is false.
- The text could still be read as part of an accessible parent's label (`RCTRecursiveAccessibilityLabel` in `RCTViewComponentView.mm`), but `src/app/_layout.tsx` puts no view around the provider.

This has not been confirmed on a simulator or with VoiceOver.

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/components/text-size-provider.tsx` | Condition is now `Platform.OS === 'web'`; comment covers iOS and says its cause was not investigated | T-1 |
| `src/hooks/use-text-size.ts` | Comments: the key stays 0 on web only; the `fontScale` timing is described as Android behavior | T-1 |
| `src/components/themed-text.tsx` | Comment no longer says Android only | T-1 |
| `src/components/route-map.tsx` | Comment no longer says Android only; rework: iOS `Marker` key includes the text size key | T-1 |
| `tests/use-text-size.test.ts` | Test name: `(iOS, web)` is now `(web)` | T-1 |

## Tests added or updated
None added; one renamed: `saglayici yokken (web) anahtar sabit kalir`. The existing tests cover the hook. No test covers the platform condition in the provider.

## Deviations from the plan
None.

## Checks run
Run before this file was written.

## Automated checks

- Commit: `53aadf7` on `fix/ios-text-size`
- Uncommitted changes: 5 uncommitted file(s) included: src/components/route-map.tsx, src/components/text-size-provider.tsx, src/components/themed-text.tsx, src/hooks/use-text-size.ts, tests/use-text-size.test.ts
- Run at: 2026-12-29T05:28:11.269Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.4s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.5s | 92 tests: 92 pass, 0 fail |

**Overall: PASS**

## Rework: map labels off their points (review.md MINOR)
Confirmed by the manager on the simulator: after the largest accessibility size and back to normal, map labels sat up and to the left of their points. `AIRMapMarker.m` (`layoutSubviews`) enlarges a marker to fit its content but never shrinks it.

**Fix**, in `src/components/route-map.tsx` only: on iOS the `Marker` key includes the text size key, so each marker is rebuilt at its new size. On Android the `Marker` key is unchanged. The key on the label `Text` stays because Android needs it; on iOS it is now redundant but harmless.

Checked by reading react-native-maps 1.29.11 (iOS), not on a device:
- **zIndex**: a new marker starts from default props, so `RNMapsMarkerView.mm` `updateProps` applies `zIndex` and the coordinate again; `getAnnotationView` then uses that `zIndex`. The selected border comes from React state (`selected`), which is kept.
- **onPress**: `prepareMarkerView` attaches the handler to each new native marker. MapKit's own selection of the old marker is lost, but the app does not use it (no callout, `onSelect` or `onDeselect`).
- **Camera**: adding and removing markers only calls `addAnnotation` / `removeAnnotation` (`AIRMap.mm`). `onMapReady`, which fits the route, fires only before the first rendering, and the `animateCamera` effect depends on `points` and `selected`, not on the key.

No test added: the component cannot run under `node --test`, so this needs the simulator.

Checks for the rework (the table under "Checks run" is from the first round):

- Commit: `7cf9f46` on `fix/ios-text-size`
- Uncommitted changes: 1 uncommitted file(s) included: src/components/route-map.tsx
- Run at: 2026-12-29T05:36:54.350Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.5s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 92 tests: 92 pass, 0 fail |

**Overall: PASS**

**To recheck on the simulator (AC-2):** with a middle point selected and the map panned, go to the largest size and back. Labels sit on their points, the selected label stays on top, tapping a label selects it, and the map does not move.

## Platform notes
- **iOS**: behavior changes. AC-1 to AC-6 are MANUAL, not run in this stage.
- **Android**: same code path as before; a quick check is enough.
- **Web**: still returns the children directly; the key stays 0.

## Assumptions
None.

## Risks and open questions
- **non-blocking**: the cause on iOS was not traced in the React Native source; the fix rests on the simulator trial in task.md. Recheck after React Native upgrades, as D-012 already asks for Android.

## Knowledge updates proposed
- `docs/knowledge/decisions.md` D-012: the text key now applies on iOS too; `key={scale}` on modals stays Android only.
- `docs/knowledge/known-issues.md` KI-15: remove or update once the manual iOS checks pass.

## Handoff notes
AC-4 needs attention on the simulator: the feedback window was not covered in the earlier trial.
