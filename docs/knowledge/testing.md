# Testing strategy

What is tested automatically, how to write tests here, and what needs a device. The gates that use these results are in [workflow.md](../sdlc/workflow.md).

## Layers

| Layer | What | How | Who |
| --- | --- | --- | --- |
| Unit and logic | everything in `src/lib/` (routing, cache, weather, time math, link parsing, text, history, widget data), the policy pages in `docs/site/` and the SDLC tooling in `.claude/` | `node:test` in `tests/*.test.ts`, run by `npm test` | developer (own logic), QA (acceptance, edge cases, regression) |
| Hooks | React hooks in `src/hooks/`, rendered with real React after the React Compiler | `tests/render-hook.ts` (happy-dom) with `node:test`; see [Hook tests](#hook-tests) | developer, QA |
| Screens | the Plan and Forecast screens, so far only for clearing history and the widget | `tests/render-screen.ts` with `node:test`; see [Screen tests](#screen-tests) | developer, QA |
| Static | types and lint | `npm run typecheck`, `npm run lint` | everyone, via the quality-gates script |
| Config health | dependency versions, `app.json` | `npx expo-doctor` (network) | release stage, when dependencies or config change |
| UI, navigation, platform behavior | layout, touch areas, gestures, real windows, map, share sheet, widget, VoiceOver/TalkBack, keyboard | manual on device or emulator, from the QA checklist | stakeholders: Android emulator on Windows, iOS on a Mac/iPhone |

Hooks and, in a limited way, screens can be tested (see below). There is no Jest, no Testing Library, no React Native renderer and no navigation or end-to-end runner; adding one would be a track L decision (new dependencies). Keep logic in `src/lib/` or in hooks: those tests are simpler than screen tests.

## Writing tests

- Files: `tests/<area>.test.ts`, run with Node's built-in runner (type stripping, no build step). Each file runs in its own process.
- Imports: relative path with the `.ts` extension, e.g. `import { planTrip } from '../src/lib/trip.ts';`. Modules under test must not import React Native, except in [screen tests](#screen-tests), which replace it.
- Names and comments in Turkish (ASCII), like the existing tests: `test('Google basarisizsa OSRM kullanir', …)`.
- Network: mock `fetch` with `t.mock.method(globalThis, 'fetch', async () => Response.json(...))`; assert the request URL and body when they matter.
- Environment read at import time (e.g. `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY`): set `process.env` first, then `await import(...)` (see `tests/routing.test.ts`).
- Time zones and DST: set `process.env.TZ` at the top of a separate file before importing (see `tests/departure-dst.test.ts`).
- Clock: `src/lib/` functions take a `now` argument; pass fixed dates. Hooks that read the clock or use timers get fake timers instead (see Hook tests).
- Native modules: inject a fake through the module's setter (e.g. `setAppleRouter`) and reset it after the test.
- Config plugins in `app.config.js`: apply them to a small manifest object without a prebuild (see `tests/app-config.test.ts`).
- HTML pages (`tests/privacy-policy.test.ts`): never pass page elements to `assert.deepEqual`; compare their text or count. Otherwise a failure takes half a minute and hides its cause.
- Caches: clear shared caches between tests (`clearRouteCache()`).
- Locales: a new user-visible string must exist in every locale; `Strings` typing catches missing keys at typecheck, and `tests/features.test.ts` checks the language list.

## Hook tests

Hooks in `src/hooks/` are tested with real React in `node:test`; `tests/use-route-duration.test.ts` is the example.

- Import `tests/render-hook.ts` first, then load the hook and anything that uses `@/` paths with `await import(...)`. `render-hook.ts` registers the `@/` resolver, compiles `src/hooks/*` with the React Compiler (as the app does, `app.json` `reactCompiler`), and sets up a happy-dom `window`. A static import would load the hook before that.
- `await renderHook(hook, props)` (it is async) returns `renders` (every value the hook returned), `last()`, and the async `rerender(props)` and `unmount()` (await them too). Wrap anything that updates state in `act`.
- Time: `t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now })`, then advance with `act(async () => t.mock.timers.tick(ms))`. This covers debounces and "now" ticks without real waiting.
- If the React Compiler cannot compile a hook, the loader throws ("React Compiler … dosyasini derlemedi") instead of silently testing uncompiled code. Fix the hook (the app would run it uncompiled too) rather than the loader.
- Dependencies for this setup (`happy-dom`, `@babel/core`, `babel-plugin-react-compiler`, `@types/react-dom`) are dev dependencies; after pulling a change to them, run `npm install`, or typecheck and tests fail with "Cannot find module 'happy-dom'".
- Reset shared state in `t.after` (route cache, fake Apple router), as for lib tests.
- Hooks that use AsyncStorage or the widget: import `tests/fake-async-storage.ts` after `render-hook.ts`. It replaces both, can fail or delay an operation, and logs their order.
- Hooks with a shared store (D-017) keep their state between tests. Load a fresh copy each time: ``await import(`../src/hooks/use-widget-trip.ts?n=${++copies}`)``.
- Every file in `src/hooks/` needs a hook the React Compiler can optimize, or the loader throws. A hook that only returns a plain value may not qualify; return an object.

## Screen tests

`tests/render-screen.ts` draws `src/app/index.tsx` and `src/app/result.tsx` without a phone. Examples: `tests/clear-history-screen.test.ts` and `tests/result-screen.test.ts`.

| Part | In these tests |
| --- | --- |
| Screens, hooks, `src/lib/`, and all components not named below (e.g. the clear button and its dialog) | Real code with real React. Components go through the React Compiler where it can compile them. |
| React Native, safe area, Expo Router, status bar, device language, theme colors | Small fakes in `render-screen.ts`. `FlatList` draws only its header, so the rows of the forecast list are missing. |
| Place input, trip planner, suggestions, feedback, privacy link, map | Drawn empty |
| Storage and widget | `tests/fake-async-storage.ts`, imported by the test |
| Network | The test mocks `fetch` |

- Import `render-hook.ts`, then `render-screen.ts`, then `fake-async-storage.ts`.
- `await openApp()` starts the app again: the state in the hooks is new, the stored data stays. Then `open('app/index.tsx')` returns the screen, with `has`, `text`, `textOf`, `press`, `back` (Android back in an open dialog) and `close`. Elements are found by `testID`.
- Set the route parameters in `router.params`. `Platform.OS` is `android` unless the test changes it; set it back afterwards.
- A new import of a phone package in a screen may need a fake in `render-screen.ts`.
- **Still needs a device:** layout, text size, touch areas, real windows and the real back gesture, navigation, the real widget, links delivered by the system, VoiceOver and TalkBack. A passing screen test does not replace the manual checklist.

## Privacy guards

Three test files fail on purpose when the privacy promises may no longer hold:

| Test | Fails when | What to do |
| --- | --- | --- |
| `data-inventory.test.ts` | a host, network call, storage key, package, permission or backup setting is added or removed | Update the policy in both languages, then both store drafts, then the list in the test. If a text only looks like a host, add it to `NOT_HOSTS`. |
| `privacy-policy.test.ts` | the two pages differ in structure, dates, contact details or links | Change both pages together. It accepts the placeholders, so it does not stop a release that still has them. |
| `widget-writes.test.ts` | another file writes to the widget, or `result.tsx` takes the clear count too late | Write through `use-widget-trip.ts` (D-016). Change the test only if the rule itself changes. |

They cannot judge the wording of the policy, or see a new field sent to a known service; review does that (KI-24).

## Regression

The whole suite runs at every gate (G3, G4, G8) through `.claude/skills/quality-gates/scripts/run-gates.ts`. Never delete or weaken an existing test to make a change pass; if a test's expectation is wrong, the requirement change must say so.

## Manual verification

QA writes the device checklist per task in `test-report.md`, grouped iOS / Android / web, with exact steps. A manual check is never reported as passed by an agent; stakeholders tick it before merging (AGENTS.md rule 7).
