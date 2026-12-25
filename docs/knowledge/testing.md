# Testing strategy

What is tested automatically, how to write tests here, and what needs a device. The gates that use these results are in [workflow.md](../sdlc/workflow.md).

## Layers

| Layer | What | How | Who |
| --- | --- | --- | --- |
| Unit and logic | everything in `src/lib/` (routing, cache, weather, time math, link parsing, text, history, widget data) and the SDLC tooling in `.claude/` | `node:test` in `tests/*.test.ts`, run by `npm test` | developer (own logic), QA (acceptance, edge cases, regression) |
| Hooks | React hooks in `src/hooks/`, rendered with real React after the React Compiler | `tests/render-hook.ts` (happy-dom) with `node:test`; see [Hook tests](#hook-tests) | developer, QA |
| Static | types and lint | `npm run typecheck`, `npm run lint` | everyone, via the quality-gates script |
| Config health | dependency versions, `app.json` | `npx expo-doctor` (network) | release stage, when dependencies or config change |
| UI, navigation, platform behavior | screens, gestures, map, share sheet, widget, VoiceOver/TalkBack, keyboard | manual on device or emulator, from the QA checklist | stakeholders: Android emulator on Windows, iOS on a Mac/iPhone |

Hooks can be tested (see below), but there is no component or screen test setup (no Jest, no Testing Library, no React Native renderer) and no end-to-end runner. Keep logic in `src/lib/` or in hooks so it can be tested. Adding a UI test stack would be a track L decision (new dependencies).

## Writing tests

- Files: `tests/<area>.test.ts`, run with Node's built-in runner (type stripping, no build step). Each file runs in its own process.
- Imports: relative path with the `.ts` extension, e.g. `import { planTrip } from '../src/lib/trip.ts';`. Modules under test must not import React Native.
- Names and comments in Turkish (ASCII), like the existing tests: `test('Google basarisizsa OSRM kullanir', …)`.
- Network: mock `fetch` with `t.mock.method(globalThis, 'fetch', async () => Response.json(...))`; assert the request URL and body when they matter.
- Environment read at import time (e.g. `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY`): set `process.env` first, then `await import(...)` (see `tests/routing.test.ts`).
- Time zones and DST: set `process.env.TZ` at the top of a separate file before importing (see `tests/departure-dst.test.ts`).
- Clock: `src/lib/` functions take a `now` argument; pass fixed dates. Hooks that read the clock or use timers get fake timers instead (see Hook tests).
- Native modules: inject a fake through the module's setter (e.g. `setAppleRouter`) and reset it after the test.
- Config plugins in `app.config.js`: apply them to a small manifest object without a prebuild (see `tests/app-config.test.ts`).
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

## Regression

The whole suite runs at every gate (G3, G4, G8) through `.claude/skills/quality-gates/scripts/run-gates.ts`. Never delete or weaken an existing test to make a change pass; if a test's expectation is wrong, the requirement change must say so.

## Manual verification

QA writes the device checklist per task in `test-report.md`, grouped iOS / Android / web, with exact steps. A manual check is never reported as passed by an agent; stakeholders tick it before merging (AGENTS.md rule 7).
