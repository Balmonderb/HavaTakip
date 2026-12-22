This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Development workflow (mandatory)

Every request to change code, configuration, tests or documentation follows the SDLC workflow in `docs/sdlc/workflow.md`, run by the main session with the `sdlc` skill (`/sdlc <request>`). It covers specialist agents, task records in `docs/sdlc/tasks/`, quality gates and git rules. Questions, explanations and read-only investigation don't need it. A stage may be skipped only as the workflow's tracks allow or when a stakeholder explicitly waives it; record the reason in the task record. The light lane (workflow §2) has no task record: its reason goes in the pull request.

Project knowledge to read before changing things: `docs/knowledge/` (architecture, testing, decisions, known issues). Stakeholder guide: `docs/sdlc/README.md`. Do not add a `CLAUDE.md`: Claude Code reads this file only while no CLAUDE.md exists.

## Code conventions

- Code comments and test names are in Turkish without diacritics (ASCII), like the existing code; `README.md` is Turkish with diacritics. Agent, skill and workflow files (`.claude/`, `docs/sdlc/`, `docs/knowledge/`) are in English.
- `src/lib/` files import each other with relative paths and the `.ts` extension (`./routing.ts`) so `node --test` can run them; app code imports with `@/…` aliases.
- Every user-visible string goes in `src/lib/strings.ts` (tr, en) and every file in `src/lib/locales/`.
- Errors shown to users are `UserError` keys from `src/lib/http.ts`, translated by `errorMessage`.
- Commit titles are short, imperative and in English ("Share in-flight route requests").

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck and tests before declaring any task done: `/quality-gates` runs all three and records the result.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Platform conventions

The app must work on iOS and Android. Web is kept building and usable (Leaflet map) but is not a release target. Android is tested on a Windows machine with the Android emulator; iOS is tested on a Mac. Code that can't be verified locally must still be kept working for the other platform.

1. **Shared by default.** Business logic (routing, weather, link parsing, time math) lives in `src/lib/` as plain TypeScript with no React Native or platform imports, so it behaves the same everywhere and is covered by `npm test`.
2. **Small differences inline.** Use `Platform.select` at the point of use (styles, font weights, icons). If a component grows more than 2 platform branches, move to rule 3.
3. **Big differences in separate files.** Define the props contract once in `<name>.types.ts` and implement it in `<name>.tsx` plus `<name>.web.tsx` / `<name>.ios.tsx` / `<name>.android.tsx` as needed; callers import `@/components/<name>` and Metro picks the file. `src/components/route-map*` is the reference example.
4. **Native settings in config.** Permissions, identifiers, native API keys and share rules go in the `ios` / `android` sections of `app.json`, or in a config plugin in `app.config.js` (for values from `.env`). Anything named `EXPO_PUBLIC_*` is bundled into the app and is public: restrict such keys (API/app restrictions, quotas) in the provider console.
5. **Check capabilities, not just the OS.** Prefer checks like "is this feature usable in this build" (see `mapAvailable` in `route-map.tsx`) over bare `Platform.OS` tests.
6. **No platform-only APIs without a fallback.** Some packages (e.g. `expo-glass-effect`, `expo-symbols`) only work on iOS; anything platform-only needs a working path on the other platform.
7. **Say what to check.** When a change touches rules 2–6, the pull request lists what to verify on each platform (see `.github/pull_request_template.md`), and it is checked on both iOS and Android before merging.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
