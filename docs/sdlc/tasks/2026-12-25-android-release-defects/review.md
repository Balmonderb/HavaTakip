# Review — 2026-12-25-android-release-defects
- Agent: code-reviewer · Stage: 7 Review · Status: complete
- Inputs read: `git diff origin/main..HEAD -- app.config.js src tests` at `726b886`; task.md, requirements.md, design.md, implementation.md; the callers of `request`, `parseTripRequest` and `putShared`; installed `expo`, `expo-router`, `expo-status-bar`, `react-native` (StatusBar) sources where cited
- Date: 2026-12-25

## Summary
Five local fixes for Android, plus stricter validation of the result link. The code is safe to merge from a code point of view: no crash, security or cross-platform defect found. The manual ACs, above all AC-21 and AC-22, are not judged here.

## Verdict
APPROVE (no BLOCKER or MAJOR; 1 NIT, optional)

## Blockers
None

## Detailed Findings

**[NIT] src/app/result.tsx:24 - Verify: a new link while the error view is shown**
Problem: Expo Router's `Try` keeps its error until `retry` is called (`expo-router/build/views/Try.js`). If a second `havatakip://result?trip=…` link reuses the mounted screen instead of adding one, the old error stays until "Try again" is tapped; the new trip then loads. I did not confirm which of the two the router does. It needs a render error first, and the app stays usable.
Fix: none needed for this task. If it is ever seen on a device, call `retry()` from the boundary when `trip` changes.

## What was checked
| Area | Result |
| --- | --- |
| Callers of `request` (Photon, Open-Meteo, Google Routes, OSRM, form, short link) | The caller's headers, method, body and cancellation are kept. `expo/fetch` accepts the `Headers` object (`RequestUtils.ts`, `normalizeHeadersInit`) and adds no default `Content-Type` for string bodies, so the form's own one stands. No service call bypasses `request`. |
| `trip` validation | Implements every FR-3 rule. `NaN` and `Infinity` fail the range comparisons. The app's only sender (`src/app/index.tsx:146`) builds requests that pass. |
| Invalid link | Both effects in `result.tsx` return early: no request, no widget update (FR-4). |
| Error boundary | `AppHeader` and `LanguageProvider` are outside it, so header and texts work. Retry remounts the screen with fresh state. |
| Modal insets | `FeedbackButton` sits inside the `Stack`, below the header, but `SafeAreaProviderCompat` does not nest a second provider when insets exist. `insets.top` is therefore the window's value, not 0. |
| Status bar | React Native's stack gives the last mounted entry priority; the layout's entry comes before the opening screen's, and unmounting restores it. |
| iOS and web | Modal styles and `key` are unchanged there, no `StatusBar` element is mounted, and web sets no User-Agent. |
| React rules | No conditional hooks, no ref or state writes while rendering. |
| Config plugin | Keeps existing values and adds each new one once. |
| Compliance | Matches design.md and its file plan; nothing unrequested; no new string, package or permission. |

**Tests catch the removed fix.** In a scratch copy I ran `tests/http.test.ts`, `tests/trip-request.test.ts` and `tests/lib.test.ts` (`pass 26`, `fail 0`), then broke one rule at a time. Each of the seven changes made at least one test fail: header not added; caller's User-Agent overwritten; longitude range, via check, year 2100 limit and `name` check removed; blank share passed through. I did not repeat this for `app.config.js`. The full suite, lint and typecheck were not rerun.

Not covered by automated tests, only by manual ACs: the User-Agent call in `_layout.tsx`, the `null` start value in `handle-share.tsx`, the error boundary, insets and status bar.

## Security Review
- **Untrusted input**: `trip` is type- and range-checked before use. Only validated numbers reach the OSRM and Open-Meteo URLs; `query` goes to Google in a JSON body, not in a URL.
- **Data sent**: only the app name and version are new.
- **Known and out of scope**: a valid link from a web page can still open a forecast, use Google Routes quota and replace the widget's trip.
- **Secrets, permissions, dependencies**: none added in the reviewed files. No new logging.

## Re-review — `726b886..e9a9d1a`, `src/components/themed-text.tsx`
**Verdict: APPROVE** (no BLOCKER or MAJOR; 1 MINOR). Read from the code only; nothing was run.

**[MINOR] src/components/route-map.tsx:76 - Verify: map marker labels do not get the fix**
Problem: the labels use React Native's plain `Text`, not `ThemedText`, and the map is inside the `Stack`. They may therefore keep the old size after a font size change (FR-12) until something else changes. The device comparison covered the plan screen, not the result screen.
Fix: check the labels with the result open. If they stay old, put the same Android-only `key` on that `Text`. The only other plain `Text` in the app's screens is on the opening screen, which is gone after about 1.5 s.

| Checked | Result |
| --- | --- |
| Lost state or focus | None. The key is on the inner `Text`, so only that text is rebuilt; buttons, inputs, lists and modals around it stay mounted. No `ThemedText` contains an input or a component with state. |
| `...rest` and `ref` | `key` comes before the spread and cannot arrive through `rest`. No caller passes a `ref`; one passed later would still reach the `Text`. |
| iOS and web | The key is always `undefined`, so nothing is rebuilt and the output is the same. New there: texts re-render when the window size changes. |
| React Compiler | The hook is called unconditionally and nothing is mutated. |
| Cost | One `Dimensions` listener per text; the result list has at most 25 rows. Texts are rebuilt only when the font scale changes. Acceptable. |

## Re-review — `b855c79..e83bdd3`, PR #11 review follow-up (2026-12-27)
**Verdict: APPROVE** (1 NIT, corrected). Written by the manager from the reviewer's report. Read from the code only; nothing was run or tried on a device.

| Finding | Result |
| --- | --- |
| Map marker labels | Resolved in code; device check open (KI-9). A label that changes size resizes its box, and the layout listener (`MarkerManager.java:293`) redraws the marker. If the box kept exactly the same size, the remount alone would not redraw it; not expected, because the box is sized by the label. |
| Language menu `key` | Resolved. `menuOpen` is outside the modal, so the menu stays open. iOS and web unchanged. |
| Shares without text | Documented as KI-11; matches FR-13. **[NIT]** "cannot be told apart" was true of `expo-sharing`, not necessarily of the app: remembering a handled share might separate most cases. |

## Re-review — `1b14059..18c246f`, new text size approach (2026-12-27)
**Verdict: APPROVE** (2 MINOR, both fixed). Written by the manager from the reviewer's report. Read from the code; tests, types and lint were run, nothing was tried on a device by the reviewer.

| Finding | Result |
| --- | --- |
| **[MINOR]** `text-size-provider.tsx`: the invisible text lay on top of the screen's top left corner, and `pointerEvents` has no effect on Android `Text`, so it could take touches from the back button | Fixed as proposed in `c2c9998`: drawn before the app content. Checked on the emulator at the largest font size |
| **[MINOR]** D-012 and architecture.md described the old approach | Fixed |

Checked: order (the measurement already uses the new scale), first and repeated measurements, no loop, no lost state or focus, startup cost, modals through context, iOS and web unchanged, React Compiler.

## Re-review — `7eb24b8`, status bar icons in modals (2026-12-28)
**Verdict: APPROVE** (1 MINOR, 1 NIT, both fixed). Written by the manager from the reviewer's report. Read from the code only.

- **Cause:** on API 30–34, androidx.core 1.18.0 reads the icon color from `decorView.systemUiVisibility`, while React Native writes it through the platform `insetsController` from API 31. A new modal therefore copies "light icons" from a correct main window. API 35 and later read the platform value.

| Finding | Result |
| --- | --- |
| **[MINOR]** D-012 asked new modals only for `key={scale}`, so the next modal would bring the defect back | Fixed: D-012 also asks for `onShow={useModalStatusBar()}` |
| **[NIT]** The hook's comment named Android 14 only; Android 12–14 are affected | Fixed |

Checked: the window is registered before `onShow` reaches JavaScript; the style stack stays correct with the opening screen, after closing, on a theme change and after the `key={scale}` remount; iOS and web get no `onShow`; no other modals in `src/`. Icons may be white for a few frames until `onShow` arrives; accepted.

## Assumptions
None.
## Risks and open questions
- **non-blocking**: whether text takes a new display size without a restart (FR-12) cannot be settled from the code; AC-22 decides.
## Knowledge updates proposed
None beyond those in design.md.
## Handoff notes
- The assigned range was empty at first because the changes were uncommitted. The final review is of `726b886`; its content matches the working tree I had read.
