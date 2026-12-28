# Requirements — 2026-12-25-android-release-defects
- Agent: requirements-analyst · Stage: 2 Requirements · Status: complete
- Inputs read: task.md; `git show e83d8bc:GOOGLE_PLAY_RELEASE_READINESS.md` (A10, A11, A12, C6, E1, E3); PRD and UX spec (searched for the affected topics); decisions.md, known-issues.md, testing.md, architecture.md, workflow.md; `src/app/*`, the components, hooks and `src/lib` modules cited below; `tests/`; installed `expo`, `expo-sharing`, `expo-status-bar` and `react-native` sources where cited
- Date: 2026-12-25

## Outcome
A driver on Android can search for a place, leave the onboarding, read the status bar, and change the text or display size without losing the plan. A malformed link shows a message instead of closing the app. iOS and web behave as they do today.

## Current behavior
Causes are in task.md. Facts that shape the requirements:
1. **Requests**: every service call goes through `request` (`src/lib/http.ts:14`): Photon, OSRM, Google Routes, Open-Meteo, the feedback form and Maps short links. It sets no User-Agent.
2. **Result link**: `parseRequest` (`src/app/result.tsx:23`) checks that `origin`, `destination` and `departure` are truthy. The same `trip` parameter carries the app's own requests (`src/app/index.tsx:146`).
3. **Modals**: `tutorial.tsx` applies only the bottom inset. `feedback-button.tsx` applies **no** inset inside the modal (task.md says "only the bottom inset"; its bottom inset is on the balloon). The language menu (`app-header.tsx:81`) already accounts for the top inset.
4. **Status bar**: no style is set in `src`. The opening screen is blue (`#1769C2`) in both themes.
5. **Size change**: Expo's template already lists `smallestScreenSize`, `screenSize`, `screenLayout` and `uiMode` in `configChanges`; only `fontScale` and `density` are missing. `handle-share.tsx` forwards an empty share as `''`, and `readSharedRoute('')` throws `noMapsLink`.

## Scope
**In scope**: the five defects in task.md, plus an error boundary for the result screen only (FR-6).

**Out of scope**: everything listed in task.md; an app-wide error boundary; validation of `recent-trips` beyond today's; restoring state after Android ends the process; new texts; layout at very large text sizes.

## Functional requirements
**1. Place search**
- FR-1: On Android and iOS, every request sent through `request` carries the User-Agent `HavaTakip/<app version>` (now `HavaTakip/1.0.0`). It contains nothing else: no device, OS, user, location or install identifier. If the version is unknown, it is `HavaTakip`. Headers, method, body and cancellation set by the caller stay unchanged.
- FR-2: On web, the app sets no User-Agent header.

**2. Result link**
- FR-3: The `trip` parameter is accepted only if all of these hold:

| Field | Valid when |
| --- | --- |
| `trip` | one string holding a JSON object; not missing, repeated, `null` or an array |
| `origin`, `destination` | object; `name` is a string (may be empty); `latitude` is a finite number from −90 to 90 and `longitude` from −180 to 180; `query` absent or a string |
| `via` | array (may be empty); each item has valid coordinates; `query` absent or a string; `name` not required |
| `departure` | finite number, greater than 0 and before 1 January 2100 (ms) |
| `arrival` | absent, or the same rule as `departure` |
| `avoid` | absent, or an array containing only `tolls`, `highways`, `ferries` |

  Unknown extra fields are ignored. A past time, or one beyond the forecast, stays valid as today.
- FR-4: An invalid `trip` shows `t.result.incomplete`, sends no network request and does not change the widget. The header's back button leads to the plan screen.
- FR-5: Every request the app builds stays valid: searched places, link stops with only coordinates, link stops with only a name (`query`), via points, avoid choices, recent trips (including old records without `avoid`), and "leave now", depart and arrive-by times.
- FR-6: If the result screen still fails while rendering, the app stays open and shows `t.errors.unexpected` with a `t.result.retry` button. The header stays usable.

**3. Modals**
- FR-7: On Android, all content of the tutorial and feedback modals starts below the status bar and display cutout and ends above the navigation bar. "Skip" and "Close" react over their whole visible area.
- FR-8: On iOS (`pageSheet`) and web, the space at the top of both modals does not change.

**4. Status bar**
- FR-9: On Android, status bar icons are dark in the light theme and light in the dark theme, on both screens and in the tutorial, feedback and language modals. They follow a theme change while the app is open.
- FR-10: While the blue opening screen is shown, the icons are light in both themes. They change to the theme's style when it ends, and before the first-run tutorial opens.

**5. Text and display size**
- FR-11: On Android, changing the font size or display size while the app is open keeps the current screen and everything entered: places, via points, avoid choices, plan time, link text, feedback text and the shown result.
- FR-12: After the change, text and layout have the same size as after a fresh start with that setting.
- FR-13: A share delivered without text (empty or only whitespace) opens the plan screen without an error. A share with text but no Maps link still shows `noMapsLink`. A share that cannot be read (exception) still shows an error, as today.

## Non-functional requirements
- NFR-1 Platforms: iOS and web keep today's behavior except for the User-Agent on iOS (FR-1). No `src/lib/` file imports React Native or Expo (D-006).
- NFR-2 Privacy: the app name and version are the only new data sent.
- NFR-3 Languages: no new user-visible strings; existing keys cover all 6 locales.
- NFR-4 Dependencies and native: no new package or permission. The only native change is adding `fontScale` and `density`; existing `configChanges` values stay.
- NFR-5 Accessibility: "Skip" and "Close" keep their role and label and are reachable with TalkBack.

## Acceptance criteria
| ID | Given / When / Then | Verify | Covers |
| --- | --- | --- | --- |
| AC-1 | Given a native app identity with version 1.0.0, when requests go to Photon, OSRM, Google Routes, Open-Meteo, the feedback form and a Maps short link, then each has User-Agent `HavaTakip/1.0.0`, and the caller's own headers, method and body are unchanged | auto | FR-1 |
| AC-2 | Given an unknown version, when a request is sent, then the User-Agent is exactly `HavaTakip` | auto | FR-1 |
| AC-3 | Given no app identity is set (as on web), when a request is sent, then it has no User-Agent header | auto | FR-2 |
| AC-4 | Given the release build, when I search "Ankara" and "Izmir" and pick results, then suggestions appear and the forecast opens | manual-android | FR-1 |
| AC-5 | Given the release build, when I share a `maps.app.goo.gl` directions link with a stop, then start, stop and destination are filled in | manual-android, manual-ios | FR-1 |
| AC-6 | Given the web app, when I search a place and open a forecast routed by OSRM, then both work and the browser's network panel shows no `user-agent` preflight | manual-web | FR-2 |
| AC-7 | Given an otherwise valid trip, when any one field breaks a rule in FR-3 (each rule tested, including missing `name`, `name: 5`, latitude 91, coordinates as text, `via` missing or `[null]`, departure `"abc"` or `1e300`, `arrival: null`, `avoid: "tolls"` or `["x"]`, repeated parameter, `null`, `[]`, broken JSON), then it is rejected without throwing | auto | FR-3 |
| AC-8 | Given each kind of request in FR-5, when it is serialized and read back, then it is accepted with the same places, times and choices | auto | FR-5 |
| AC-9 | Given a trip with a past departure, or one 30 days ahead, when it is read, then it is accepted | auto | FR-3 |
| AC-10 | Given the app is closed, and again while it is open, when `havatakip://result?trip=<places without name>` is opened, then the app stays open, shows "Trip details are missing…", and back leads to the plan screen | manual-android, manual-ios | FR-4 |
| AC-11 | Given a typed trip, a shared link with a coordinates-only stop, and a recent trip, when I open the forecast for each, then none shows the missing-details message | manual-android, manual-ios | FR-5 |
| AC-12 | Given a development build with a temporary `throw` in the result screen (not committed), when a forecast opens, then the message and retry button of FR-6 show and the header's back button works | manual-android | FR-6 |
| AC-13 | Given a first start, when the tutorial opens and I tap the middle and the top edge of "Skip", then it closes each time (reopen with "?"); no text lies under the status bar and the buttons are above the navigation bar | manual-android | FR-7 |
| AC-14 | Given the feedback modal, when I tap the top edge of "Close", then it closes; with the keyboard open, "Send" is reachable, at the latest after closing the keyboard | manual-android | FR-7 |
| AC-15 | Given both modals before and after the change, when compared, then the space at the top is the same | manual-ios, manual-web | FR-8 |
| AC-16 | Given the light theme and then the dark theme, when I view the plan and result screens and open the tutorial, feedback and language modals, then clock and signal icons are readable in each | manual-android | FR-9 |
| AC-17 | Given the plan screen is open, when I switch the system theme, then the icons change with it | manual-android | FR-9 |
| AC-18 | Given cleared app data and the light theme, when the app starts, then icons are light on the blue screen and dark on the plan screen and in the tutorial that opens by itself | manual-android | FR-10 |
| AC-19 | Given light and dark theme, when I open the app and both modals, then the status bar is at least as readable as before the change | manual-ios | NFR-1 |
| AC-20 | Given the generated Android manifest settings, when the config is applied, then the main activity's `configChanges` contains `fontScale` and `density` once each and every earlier value | auto | FR-11, NFR-4 |
| AC-21 | Given a filled form with an open planner, and separately an open result, when I change the font size and then the display size and return, then the screen and all input are unchanged | manual-android | FR-11 |
| AC-22 | Given AC-21, when I compare with a fresh start at the same setting, then text and layout sizes match, with no cut-off that the fresh start does not have | manual-android | FR-12 |
| AC-23 | Given a share that is empty or only whitespace, when it is handed to the form, then nothing is imported and no error results; given text without a Maps link, then the result is `noMapsLink` | auto | FR-13 |
| AC-24 | Given the app was opened by sharing a Maps link, when I change the font size and return, then no error shows and the imported route is still there | manual-android | FR-11, FR-13 |
| AC-25 | Given another app, when I share "hello" to HavaTakip, then "No Google Maps or Apple Maps link found in the text." shows | manual-android, manual-ios | FR-13 |

## Impact
| Area | Files / items | Change expected |
| --- | --- | --- |
| Requests | `src/lib/http.ts`, app start (`src/app/_layout.tsx`) | app identity supplied from outside `src/lib/`; web supplies none |
| Result link | `src/app/result.tsx`; validation moves to `src/lib/` so it can be tested | FR-3 to FR-6 |
| Modals | `src/components/tutorial.tsx`, `src/components/feedback-button.tsx` | top inset on Android |
| Status bar | `src/app/_layout.tsx`, `src/components/opening-screen.tsx` | style by theme and opening state |
| Size change, share | `app.config.js`, `src/app/handle-share.tsx`, `src/lib/shared-inbox.ts` | config plugin; blank share ignored |
| Tests | `tests/` | new tests. No existing expectation needs to change: `tests/lib.test.ts:127` uses a real link, and the `fetch` mocks check only method and body |
| Strings, storage keys, widget, share text | – | none |
| Docs | architecture.md (`http.ts`, shared links), README "Servisler" if the User-Agent is worth stating | docs stage decides |

## Conflicts with existing decisions or docs
None. The PRD's privacy line ("Feedback sends only the message, its type, the app version and the date") still holds for the form fields; the User-Agent repeats the app version.

## Recommended track
L — the fix for defect 5 changes native Android configuration, as task.md states.

## Assumptions
- The error boundary (FR-6) is part of defect 2, because the report's action for the crash includes one and task.md lists its absence as part of the cause. It is limited to the result screen and existing texts to stay proportionate. Stakeholders can drop FR-6 and AC-12 at G1 without affecting the rest.
- The year 2100 limit is mine. A huge number gives an invalid date, which can fail while formatting times. The app itself plans at most 14 days ahead.
- An unknown `avoid` value rejects the whole link rather than being dropped, so a trip never silently ignores a choice.
- FR-1 includes iOS so services see one identity. Whether place search fails on iOS today is not known (the report did not test it).

## Risks and open questions
No blocking questions.
- **non-blocking**, web: OSRM's preflight answer allows only `X-Requested-With, Content-Type` (checked with `curl` on 2026-12-25; Photon, Open-Meteo and Google Routes do allow `user-agent`). A browser that sends a custom User-Agent would lose OSRM routing, hence FR-2.
- **non-blocking**, short links: Google may answer a different User-Agent with a page instead of a redirect. `readSharedRoute` handles both, but AC-5 must be checked on a device.
- **non-blocking**, status bar: React Native copies the icon style to a modal when the modal is shown (`ReactModalHostView.kt`, `updateSystemAppearance`). The first-run tutorial opens 1.7 s after start and the opening screen ends at about 1.55 s, so a late style change would leave light icons on the white tutorial (AC-18). A theme change while a modal is open may not reach that modal; this is accepted.
- **non-blocking**, text size: without a restart, React Native itself must apply the new size. The installed version has this enabled (`enableFontScaleChangesUpdatingLayout` defaults to true), but it is not proven on a device. If AC-22 fails, the setting would trade lost input for wrong text size, and stakeholders must decide.
- **non-blocking**, older Android: the defects were seen on Android 17 only. Check AC-13, AC-14 and AC-16 on one version below 15 too, if an emulator image is available, for a doubled gap at the top.
- **non-blocking**, suggestion (not included): a valid link from a web page can still open a forecast and replace the widget's trip.

## Knowledge updates proposed
- `docs/knowledge/architecture.md`: requests carry `HavaTakip/<version>` on iOS and Android, not on web, with the OSRM reason.
- `docs/knowledge/architecture.md`: the `trip` parameter is untrusted input and is validated in `src/lib/`; a new `TripRequest` field must be added to the validation.

## Handoff notes
- Architect: the validation, the blank-share rule and the User-Agent need to be reachable from `node:test`. AC-20 needs the config change testable without a prebuild.
- Architect: on Android a share without text comes back as an empty list, not an exception (`SimpleShareIntentDataParser.kt:21`), so the blank share and the read failure in FR-13 can be told apart.
- Manager: task.md, defect 3, says both modals apply the bottom inset. The feedback modal applies none; FR-7 covers it.
- Manager: AC-5, AC-10, AC-11, AC-15, AC-19 and AC-25 need the Mac or iPhone. All Android checks need a new release build because of the native change; AC-12 needs a development build.
