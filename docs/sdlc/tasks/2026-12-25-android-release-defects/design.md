# Design and plan — 2026-12-25-android-release-defects
- Agent: mobile-architect · Stage: 3–4 Design and plan · Status: complete
- Inputs read: task.md, requirements.md; AGENTS.md; architecture.md, decisions.md, testing.md, known-issues.md; the `src/` files cited below; installed sources of `expo` 58.1.3, `react-native` 0.88.2, `expo-router`, `expo-status-bar`, `expo-sharing`, `expo-localization`, `react-native-safe-area-context`; Expo docs (SDK 58 `status-bar` and `expo`; Expo Router error handling)
- Date: 2026-12-25

In this file `RN/` means `node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/` and `RNC/` means `node_modules/react-native/ReactCommon/react/renderer/`.

## Problem Framing
Five Android defects (FR-1 to FR-13, AC-1 to AC-25). Each has a small local fix; no new module boundary, dependency, string or permission is needed. The one uncertain part is FR-12: whether React Native applies a new **display size** to all text without a restart. The sources do not settle it, so AC-22 decides it on a device.

## Recommended Design

### 1. User-Agent (FR-1, FR-2)
`src/lib/http.ts` gets a setter, like `setAppleRouter` (`src/lib/routing.ts`):

```ts
export const userAgentFor = (version?: string | null): string; // 'HavaTakip/1.0.0', or 'HavaTakip'
export function setUserAgent(value: string | null): void;      // null: no header (web, tests)
```

- `request` builds `new Headers(init.headers)` and adds `User-Agent` only when a value is set and the caller did not send one. With no value, `init` is passed on exactly as today.
- `src/app/_layout.tsx`, at module level next to `setAppleRouter`: `if (Platform.OS !== 'web') setUserAgent(userAgentFor(Constants.expoConfig?.version));`. `feedback-button.tsx:42` already reads the version this way.
- **The header reaches the network on both platforms** (read in the sources, not run): global `fetch` is `expo/fetch` on native; `normalizeHeadersInit` (`expo/src/winter/fetch/RequestUtils.ts:107`) accepts a `Headers` object; Android passes the list to OkHttp (`NativeRequest.kt:52-56`), which adds its own `okhttp/4.9.2` only when the header is missing; iOS calls `addValue(_:forHTTPHeaderField:)` (`ExpoURLSessionTask.swift:37`).
- `Headers` lowercases names. That is harmless: HTTP names, and OkHttp's lookup of `Content-Type`, ignore case.

### 2. Result link (FR-3 to FR-6)
- **Validator**: `parseTripRequest(param: unknown): TripRequest | null` in `src/lib/trip.ts`, directly below the `TripRequest` type, so whoever adds a field sees it. It implements the FR-3 table, never throws, and returns the parsed object unchanged. Compare `avoid` values against an array, not with `in` on an object (`'toString' in {}` is true).
- **`isPlace` from `history.ts` is not reused.** It checks neither range nor finiteness (`1e999` parses to `Infinity`), and via points have no `name`. Making it stricter would change what recent trips accept, which is out of scope. The new code needs one point check that place and via share.
- `result.tsx` replaces its local `parseRequest` with it. The existing `!request` branch already shows `t.result.incomplete`, and both effects return early without a request, so nothing is fetched and the widget stays. The header's back button already falls back to `replace('/')` (`app-header.tsx:38`).
- **Error boundary**: export `ErrorBoundary` from `result.tsx` (Expo Router's route export). The router wraps the route in a plain React error boundary with no development-only condition (`expo-router/build/useScreens.js:203`, `views/Try.js`), so it works in release. It also catches errors thrown in effects. React Native reports caught errors as non-fatal. `AppHeader` sits outside the `Stack`, so it stays usable.
- The component shows `t.errors.unexpected` (`accessibilityRole="alert"`) and a `Button` with `t.result.retry` that calls `retry()`. Reuse `styles.center`; type the props with `ErrorBoundaryProps` from `expo-router`.

### 3. Modals (FR-7, FR-8)
- `tutorial.tsx`: `paddingTop: insets.top` on Android, 0 elsewhere. The bottom is already right.
- `feedback-button.tsx`: on Android `paddingTop: insets.top + Spacing.three` and `paddingBottom: insets.bottom + Spacing.three`; elsewhere the style stays as it is.
- **No doubled gap below Android 15.** Expo's template sets `edgeToEdgeEnabled=true`, which turns on React Native's edge-to-edge flag on every Android version. The modal window is then always edge-to-edge and adds no padding itself (`RN/views/modal/ReactModalHostView.kt:363`). `useSafeAreaInsets` gives the activity's insets, and both windows cover the same area.
- **Remount on a display size change**: give both `<Modal>`s `key={scale}` on Android only (`useWindowDimensions().scale`). A modal learns its size only when its pixel size changes (`ReactModalHostView.kt:536`). A display size change keeps the pixels and changes the density, so an open modal would keep the old dp width; at a larger display size "Skip" and "Close" would end up off screen. The step, message and type live above the `Modal`, so they survive.

### 4. Status bar (FR-9, FR-10)
Two `<StatusBar>` elements from `expo-status-bar`, both only on Android:
- `_layout.tsx`, **before** `<OpeningScreen>`: `style={dark ? 'light' : 'dark'}`, from the `dark` value that also colors the header.
- `opening-screen.tsx`, inside the opening view: `style="light"`.

The last mounted element wins, so the opening screen's style applies while it is mounted, and unmounting it (`done`) restores the theme style. No state has to be lifted.

**Timing (AC-18)**: the opening screen ends about 1.55 s after `ready`; the tutorial opens after 1.7 s plus a storage read. The order is not critical either: `StatusBarModule.setStyle` also updates open modal windows (`RN/modules/statusbar/StatusBarModule.kt:96`), and a modal copies the activity's style when shown (`:43`). A late change, or a theme change while a modal is open, therefore still reaches it. This is better than requirements.md assumed.

iOS is left out on purpose: its default style already follows the theme, and an app-wide style could change how the bar looks above a `pageSheet` (NFR-1).

### 5. Font and display size (FR-11, FR-12)
Config plugin `withSizeChanges` in `app.config.js`: `withAndroidManifest` → `AndroidConfig.Manifest.getMainActivityOrThrow` → split `android:configChanges` on `|`, add `fontScale` and `density` through a `Set`, join. Always listed in `plugins`; update the file's comment that says only `.env`-dependent settings live there.

**Test without a prebuild (tried in a scratch script, works)**: call the exported config function with `app.json`'s `expo` object, find the plugin by function name, apply it to `{ name, slug }`, then call `config.mods.android.manifest({ ...config, modResults, modRequest: {} })` with a small manifest object. This also proves the plugin is registered, and needs no extra export.

**Does React Native update without a restart?**

| Part | Finding in the sources | Verdict |
| --- | --- | --- |
| Font size: text and layout | `ReactHostImpl.kt:733` refreshes the metrics and requests a layout; the new scale goes to the layout (`ReactSurfaceImpl.kt:178`) and marks text for measuring (`RNC/components/view/YogaLayoutableShadowNode.cpp`, `configureYogaTree`). The scale is part of the text attributes, so text is rebuilt. | expected to work |
| Text inputs | `ReactEditText.kt:1029` reapplies its text attributes | expected to work |
| Display size: layout | the new density goes through the same path and invalidates Yoga's cache | expected to work |
| Display size: **text** | A text view gets new pixel sizes only if its content compares as changed (`RNC/components/text/ParagraphShadowNode.cpp:168`). That comparison holds the font scale and the text's *previous* layout, not the new density. Text laid out more than once with the same result can compare as equal and keep its old pixel size. | **uncertain** |
| Open modal, display size | see section 3 | fixed by the `key` |
| Border width, elevation, `hitSlop`, map line width | converted to pixels when set, not again | slightly off until redrawn; cosmetic |

**To confirm on a device (AC-21, AC-22, AC-24)**, for font size and display size separately, smaller and larger: every text on the plan screen (especially after typing and changing the time, which lays text out repeatedly), the result list, map markers, the header's distance from the status bar, and the feedback modal left open during the change.

**If AC-22 fails for display size only**: first try `key={scale}` on the `Text` in `themed-text.tsx` (Android only), which remounts text but keeps all state. If that is not enough, removing `density` means display size changes restart the app again; that contradicts FR-11 and is a stakeholder decision. Do not build either in advance.

### 6. Blank share (FR-13)
The rule goes in `putShared` (`src/lib/shared-inbox.ts`), where `node:test` reaches it:

```ts
/** null: paylasim okunamadi, form hata gosterir. Bos ya da yalnizca bosluk: yok sayilir. */
export function putShared(text: string | null): void; // null -> '' ; blank -> nothing pending ; else text
```

`handle-share.tsx` starts with `let shared: string | null = null` and otherwise stays the same, so a read exception passes `null`. The form then receives `''` and shows `noMapsLink`, exactly as today. For a blank share `takeShared()` returns `null`, which `index.tsx:96` already skips. `index.tsx` does not change.

## Alternatives Considered
| Topic | Alternative | Why not |
| --- | --- | --- |
| User-Agent | Pass it in each service call | Six call sites; a new one would miss it |
| User-Agent | Import `expo-constants` in `http.ts` | Breaks D-006 and `npm test` |
| Error boundary | Own class component around the screen | Same behavior with more code |
| Status bar | Lift the opening state into `AppShell` | Changes the opening animation's effect dependencies for no gain |
| Status bar | `expo-status-bar` config plugin | One fixed style; cannot follow the theme |
| Modal inset | `SafeAreaView` or a provider inside the modal | Would also change the iOS `pageSheet` spacing (FR-8) |
| Size change | Save the form and restore it after a restart | Much larger, and needs new storage |
| Blank share | Check in `handle-share.tsx` or `index.tsx` | Not testable; AC-23 is automatic |

## Key Boundaries
- `src/lib/`: User-Agent rule, trip validation, blank-share rule. No React Native or Expo import (D-006).
- `src/app/_layout.tsx`: the only place that connects Expo values (version, platform, theme) to them.
- Components: Android insets, modal `key`, status bar elements, inline `Platform.OS` checks (rule 2).
- `app.config.js`: native Android setting. No platform files, storage keys or native modules change.

## Security and Privacy
- **Data leaving the device**: app name and version in the User-Agent, to services already in use. Nothing else.
- **Untrusted input**: any web page can open `havatakip://result?trip=…`. It is now fully validated before use. A *valid* link can still open a forecast and replace the widget's trip (known, out of scope).
- Permissions, keys: no impact.

## Platform Impact
| Platform | Changes | Check on a device |
| --- | --- | --- |
| Android | All five fixes. Needs a **new native build** (manifest). | AC-4, 5, 10–14, 16–18, 21, 22, 24, 25. Also AC-13, 14, 16 on one version below 15, if available |
| iOS | User-Agent, link validation, error boundary, blank share. No layout or status bar change. | AC-5, 10, 11, 15, 19, 25 |
| Web | Link validation and error boundary only. No User-Agent. | AC-6, 15 |

## Decisions
Proposed for decisions.md **after AC-22 passes**: *Android handles font and display size changes without restarting the activity.* Context: a restart lost the plan. Decision: `fontScale|density` in `configChanges`, through `app.config.js`. Consequence: React Native must apply new sizes itself, so recheck AC-21 and AC-22 on React Native upgrades; a new full-screen modal needs the same `key`.

## Implementation Plan
One developer, in this order. No task runs in parallel: T-1 and T-5 share `_layout.tsx`, and the rest is too small to split. Comments and test names are Turkish in ASCII.

| Task | Description | Files (owned) | Depends on | Parallel? | Verifies | Size |
| --- | --- | --- | --- | --- | --- | --- |
| T-1 | User-Agent setter, header in `request`, call in the layout | `src/lib/http.ts`, `src/app/_layout.tsx`, `tests/http.test.ts` (new) | – | no | AC-1, 2, 3. Tests: set, unknown version, not set (`init` unchanged), caller's headers, method and body kept. Reset with `setUserAgent(null)` | S |
| T-2 | `parseTripRequest`; use it in the result screen; `ErrorBoundary` export | `src/lib/trip.ts`, `src/app/result.tsx`, `tests/trip-request.test.ts` (new) | – | no | AC-7, 8, 9: one rejected case per FR-3 rule and one accepted case per FR-5 kind, built with `tripTimeRequest` where it applies. AC-10, 11, 12 manual | M |
| T-3 | Blank share rule; `null` for an unreadable share | `src/lib/shared-inbox.ts`, `src/app/handle-share.tsx`, `tests/lib.test.ts` (add next to the existing shared-text test) | – | no | AC-23: `''`, whitespace and newlines give `null`; `null` gives `''`; "merhaba" is kept and `readSharedRoute` rejects it with `noMapsLink` | S |
| T-4 | Android insets and `key` on both modals | `src/components/tutorial.tsx`, `src/components/feedback-button.tsx` | – | no | AC-13, 14, 15 manual; the diff shows iOS and web styles unchanged | S |
| T-5 | Status bar style by theme and opening state | `src/app/_layout.tsx`, `src/components/opening-screen.tsx` | T-1 | no | AC-16, 17, 18, 19 manual | S |
| T-6 | `withSizeChanges` plugin | `app.config.js`, `tests/app-config.test.ts` (new) | – | no | AC-20: both values once, earlier values kept, second run changes nothing, one value already present. AC-21, 22, 24 manual | S |
| T-7 | Run `/quality-gates`; report results and deviations in implementation.md | – | T-1 to T-6 | no | lint, typecheck, all tests (baseline 77 pass) | S |

QA adds the per-service part of AC-1 (Photon, OSRM, Google, Open-Meteo, form, short link) through the real `src/lib` functions.

## Risks
- **Display size and text** (section 5) is the main risk; only a device can settle it.
- **AC-12** needs a temporary `throw` in a development build. LogBox appears first and must be dismissed to see the screen. Make sure the `throw` is not committed.
- **Mount order**: the layout's `<StatusBar>` must stay before `<OpeningScreen>`, or the theme style wins during the opening. Note it in a comment.

## Assumptions
- The Android build uses Expo's template defaults (`edgeToEdgeEnabled=true`). The project sets nothing that changes this.
- On Android the retry button may show the same error again if the cause persists; FR-6 asks only that the app stays open and usable.

## Risks and open questions
No blocking questions.
- **non-blocking**, AC-22 for display size: fallback in section 5; dropping `density` would need the stakeholders.
- **non-blocking**, language menu: left open during a display size change, it can be misplaced until closed. A tap anywhere closes it and it holds no input, so it gets no `key`.
- **non-blocking**, Android's "Bold text" setting and a system language change still restart the app; NFR-4 limits the change to two values.
- **non-blocking**, Google may answer the new User-Agent differently for short links (AC-5).

## Knowledge updates proposed
- `docs/knowledge/architecture.md`: User-Agent on iOS and Android, not on web, with the OSRM preflight reason; `trip` is untrusted input validated by `parseTripRequest`; a blank share is ignored in `shared-inbox`.
- `docs/knowledge/decisions.md`: the entry under Decisions, once AC-22 passes.
- `docs/knowledge/testing.md`: config plugins can be tested without a prebuild (`tests/app-config.test.ts`).

## Handoff notes
- Manager: nothing was built or run except the scratch script for the config plugin test. All other platform statements come from reading sources.
- Manager: Android checks need a new native build; a JavaScript reload does not pick up T-6.
- QA: put AC-22 for display size first in the device checklist, because its result can change the design.
