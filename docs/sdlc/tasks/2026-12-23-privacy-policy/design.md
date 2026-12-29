# Design and plan — 2026-12-23-privacy-policy
- Agent: mobile-architect · Stage: 3–4 Design and plan · Status: complete, waiting for G2
- Inputs read: task.md, requirements.md, AGENTS.md, workflow.md, docs/knowledge/{architecture,testing,decisions,known-issues}.md; the affected files in `src/`, `tests/`, `app.json`, `app.config.js`; PR #12's design.md (`4b933aa`); installed source of expo, expo-web-browser, expo-widgets, expo-router, expo-sharing, async-storage, react-native-maps, react-native-web; the generated `ios/` folder in the main checkout; the official pages listed under "Store answers"
- Date: 2026-12-29

## Summary for Baran and balmonderb

**What will be built**
- A privacy policy page in Turkish and one in English, published from this repository.
- A "Privacy policy" link at the bottom of the Plan screen. It opens the page inside the app.
- A "Clear history" button beside "Recent searches". It asks first, then deletes the recent trips and empties the widget.
- The app's own requests stop using cookies and stop leaving copies on the phone.
- Draft answers for the App Store and Google Play privacy forms.
- No new library.

**What is risky**
1. **The page address contains the repository name.** If the repository is renamed after release, the link in installed apps breaks. GitHub does not redirect these addresses.
2. **Apple asks for something we cannot fully promise.** Its rules want the policy to confirm that every service protects data as well as we do. We have no contract with Photon or OSRM (P4).
3. **Cookies and copies on Android** were only checked in source code. The device test (AC-25) is the first proof.

**What you need to decide**

| # | Question | Recommendation | Needed before |
| --- | --- | --- | --- |
| P1 | Do you approve this design and plan (G2)? | Yes | the first code change |
| P2 | May we add one entry to `app.json` that tells Apple why the app shares storage with its widget? It changes no permission. The widget and share extensions need their own files too; we propose a separate task for those, as a blocker for the first App Store upload | Yes to both | T-6 |
| P3 | May we add a GitHub workflow that publishes only the policy folder? An admin must choose "GitHub Actions" under Settings → Pages | Yes. Publishing all of `docs/` would also put our task records on the website | merging |
| P4 | Is this wording acceptable: "these services follow their own privacy policies, and we have no contract with them", with links to them? | Yes, because it is true. Apple could still object in review | store submission |
| P5 | Will the repository keep its name and owner after release? | Decide together with the app name. If unsure, use a custom domain before the first release | store submission |

The pages go online only after merging, so opening the real page (AC-11, AC-14) is checked right after the merge. Before the merge you check that the link opens the correct address.

---

## Problem Framing
The policy must describe what the code does (FR-1 to FR-9, FR-22) and stay true later (NFR-9). The app needs a link (FR-10 to FR-12), a clear that really clears (FR-13 to FR-16) and cleaner requests (FR-21). The hard parts are:
- knowing whether the widget holds a trip: Android has no way to read it back;
- keeping a cleared trip cleared;
- store forms whose definitions differ.

## Recommended Design

### 1. Policy pages (FR-1 to FR-9, FR-22)

| File | Address |
| --- | --- |
| `docs/site/privacy/tr/index.html` | `https://balmonderb.github.io/HavaTakip/privacy/tr/` |
| `docs/site/privacy/en/index.html` | `https://balmonderb.github.io/HavaTakip/privacy/en/` |
| `docs/site/privacy/style.css` | shared, light and dark, no external files |

- **Publishing:** new `.github/workflows/pages.yml` uploads only `docs/site`. It runs on pushes to `main` that touch `docs/site/**` and on manual start. It uses only GitHub's own actions (`checkout`, `upload-pages-artifact`, `deploy-pages`) with `contents: read`, `pages: write`, `id-token: write` and the `github-pages` environment. No build step.
- **In the app:** new `src/lib/privacy.ts` holds the base address and `privacyPolicyUrl(language)`: `tr` gives the Turkish page, everything else the English one.
- **Outline**, same section ids in both languages, because tests use them:

| Section id | Content |
| --- | --- |
| `summary` | FR-2 (a) to (c) |
| `services` | the FR-3 table, app name and version, cookies |
| `on-device` | FR-4, including backups |
| `deletion` | FR-5, including Android restore |
| `feedback` | 12 months, who can read it |
| `security` | HTTPS, services follow their own policies, links to them |
| `contact` | contact and publisher |
| `changes` | dates and how changes are announced |

- **Placeholders** are visible text inside `<mark>`.
- **Points the text must get right**, beyond the requirements:
  - Feedback is anonymous, so a deletion request must quote the message and its approximate date. Otherwise nobody can find the row.
  - "Normal request data" includes the phone's language setting.
  - Tapping a marker on the Android map can show Google's own buttons, which open Google Maps with that place (`toolbarEnabled` is on by default).
  - The device also keeps a marker that the widget holds a trip (section 4).

### 2. Privacy link (FR-10 to FR-12)
- New `src/components/privacy-link.tsx`, the last item in the Plan screen's scroll content. One tap from home. It is not repeated in the header or guide.
- **iOS and Android:** `openBrowserAsync` from `expo-web-browser`, already installed. The page opens over the app, so the form keeps its state.
- **Web:** `Linking.openURL`, which opens a tab with `noopener`. `openBrowserAsync` would open a small popup window there.
- **Failure:** Android throws when no browser exists. The component catches this and shows `errorMessage(new UserError('openPage'))` below the link. Offline, the browser shows its own page, which AC-12 allows.
- Role `link`, height at least 48. In es, fr, hi and zh the label itself says that the page is in English.

### 3. Requests without cookies and copies (FR-21)
`withUserAgent` in `http.ts` becomes `withAppSettings`:

| | iOS and Android (User-Agent set) | Web (User-Agent is null) |
| --- | --- | --- |
| `credentials: 'omit'` | yes | yes |
| `cache: 'no-store'` | yes; ignored by Expo, harmless | yes |
| header `Cache-Control: no-store` | yes, always | no (CORS) |
| `User-Agent` | as today | no |

- `http.ts` stays free of React Native. `_layout.tsx` already calls `setUserAgent` on phones only, so no second switch is needed. The comment must say that `null` means "browser".
- Source check: with `omit`, iOS sets `httpShouldHandleCookies = false` (`ExpoURLSessionTask.swift:34`) and Android uses `CookieJar.NO_COOKIES` (`NativeRequest.kt:42`).
- Short links still work without cookies: `parseDirectionsUrl` already handles Google's consent page (`maps-link.ts`). AC-26 confirms it.

### 4. Clear history (FR-13 to FR-16)

**Recent trips.** `useRecentTrips` gains `clear(): Promise<boolean>`.
- A counter in a ref increases on `clear` and on `remember`. The first load notes the counter when it starts and drops its result if the counter has changed. So a clear always wins.
- This also stops the late load from replacing a newer list after `remember`. Older trips are still lost from storage in that case, as today.
- The list empties at once. If deleting from storage fails, the list comes back and `clear` returns `false`. A privacy control must not fail silently.

**Does the widget hold a trip?** New `src/hooks/use-widget-trip.ts`:

```ts
useWidgetTrip(): boolean                  // Plan screen
noteWidgetTrip(onWidget: boolean): void   // after a real write or reset
widgetGeneration(): number                // increases on every clear
```

- It is a small shared value plus a new AsyncStorage key `widget-trip` (`'1'` or absent). It holds no trip data. The Plan screen stays mounted under the forecast, so a shared value is needed for it to update.
- A late first read never overrides a newer note, as above.
- On iPhone the widget looks empty 1 hour after arrival, but its stored timeline still contains the place names. The button therefore stays available until the user clears. This is intended.

**Widget calls** in `update.ts` and `update.web.ts`:
- `updateTripWidget(...)` returns `true` only when it really wrote to a widget. On web and in Expo Go it returns `false`, so the button does not appear there for a widget-only trip.
- New `clearTripWidget()` calls `widget.updateSnapshot(EMPTY_WIDGET)`. The library turns this into a one-entry timeline on iOS, so one line serves both platforms. It returns `false` only on an error.

**A cleared trip stays cleared.** `result.tsx` notes `widgetGeneration()` when it starts planning and writes to the widget only if the number is unchanged. Without this, a forecast screen still in memory could write the old trip again, for example after a language change. In today's navigation the forecast is normally closed by then, so this is a cheap safeguard.

**Order on confirm:** close the dialog, call `clearTripWidget()`, then `noteWidgetTrip(false)` if it worked, then `clear()`. If either part fails, the Plan screen shows `UserError('clearHistory')` and the button stays.

**Where the button sits.** New `src/components/clear-history.tsx` (text button plus dialog):
- with recent trips: at the right of the "Recent searches" heading;
- with only a widget trip: in the same place, beside the line "The last trip is saved for the widget".

### 5. Confirmation dialog (FR-14)
New `src/components/confirm-dialog.tsx`, one implementation for iOS, Android and web:
- a transparent `Modal` with `key={Platform.OS === 'android' ? scale : undefined}` and `onShow={useModalStatusBar()}` (D-012);
- the backdrop is a sibling behind the box, with a label and `onAccessibilityTap`, copied from `app-header.tsx`. Tapping it, or Android's back button, cancels;
- the box scrolls and has a maximum height, so large text stays reachable (lesson from KI-17). Buttons are stacked and at least 48 high;
- "Clear" uses a new `destructive` style in `button.tsx` (`theme.error`).

### 6. iOS privacy manifest

| Finding | Evidence |
| --- | --- |
| AsyncStorage is not the problem. Version 2.2.0 declares only file timestamps, and the app manifest includes that reason | its `PrivacyInfo.xcprivacy`; `ios/HavaTakip/PrivacyInfo.xcprivacy` |
| The app's manifest has `CA92.1` for `UserDefaults`, which covers only data private to the app | same file; Apple's reason text |
| `expo-widgets` and `expo-sharing` use the shared App Group, which needs `1C8F.1`. Neither package ships a manifest | `WidgetsStorage.swift:3`, `SharingModule.swift:93,126` |
| The widget and share extensions also use it and have no manifest. Apple says each bundle whose code uses such an API needs one | `ios/ExpoWidgetsTarget`, `ios/expo-sharing-extension`; [Apple](https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api) |

- **In this task (T-6, if P2 is yes):** add `1C8F.1` under `ios.privacyManifests` in `app.json`. Expo merges it with the existing entries.
- **Separate task:** manifests for the two extensions need a config plugin in `app.config.js` and a native build. Apple has rejected uploads without required reasons since May 2024, so this blocks the first App Store upload.

### 7. Keeping policy and code in step (NFR-9)
New `tests/data-inventory.test.ts` fails when something changes that the policy describes. Its message says: update the policy, both store drafts, then this list. It compares fixed lists with:
- the hosts in network code in `src/`, each mapped to the name both policy pages must contain;
- the AsyncStorage keys;
- the names in `dependencies` (a new SDK may collect data);
- `app.json`: no permissions and no location or microphone texts.

It also covers AC-24 (no network call outside `http.ts`). It cannot judge wording; AC-4 and the stage 7 review do that.

**Placeholders as release blockers:** the policy test expects both placeholders in both pages. Whoever fills in the real values must change that test in the same pull request, so one language cannot be forgotten. `release.md` lists both as blockers for both stores (FR-18).

## Store answers (drafts for `release.md`)
Read on 2026-12-29. Neither store's page shows a "last updated" date; the newest entry in Google's change log is from 2023-12-05. I read the pages through a tool that quotes and summarizes, so **whoever fills in the forms must compare the wording once more**.

### Apple App Privacy
Source: [App privacy details](https://developer.apple.com/app-store/app-privacy-details/). "Collect" means sending data off the device so that we or our partners can access it for longer than the request needs.

| Data type | Answer | Why |
| --- | --- | --- |
| Tracking | No | Holds only with FR-21 in the build |
| Search History | App Functionality, not linked, no tracking | Text goes to Photon; we do not know how long it is kept |
| Precise Location | App Functionality, not linked, no tracking | Cautious. The app never reads the location, but it sends coordinates with 3 or more decimals, which is Apple's limit for "precise". Open-Meteo keeps logs for 90 days |
| Customer Support (User Content) | App Functionality, not linked, no tracking | Feedback. The exception for optional data does not apply, because the form shows no user name |
| Other Diagnostic Data | App Functionality, not linked, no tracking | OS name and version in feedback |
| App name and version in requests | Not declared | No matching type; the same for all users |

This confirms decision 5. The iPhone app uses Apple Maps, so Google's map SDK does not appear here.

### Google Play Data safety
Sources: [Data safety form](https://support.google.com/googleplay/android-developer/answer/10787469), [User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311), [Maps SDK disclosure](https://developers.google.com/maps/documentation/android-sdk/play-data-disclosure).

| Data type | Collected | Shared | Required? | Purpose | Source |
| --- | --- | --- | --- | --- | --- |
| Precise location | yes | yes | required | App functionality | route points |
| In-app search history | yes | yes | required | App functionality | Photon |
| Other user-generated content | yes | no | optional | App functionality | feedback |
| Diagnostics | yes | yes | required | App functionality, Analytics | Maps SDK; OS version in feedback |
| Crash logs | yes | yes | required | Analytics | Maps SDK |
| App interactions | yes | yes | required | Analytics | Maps SDK (moving the map) |
| Device or other IDs | yes | yes | required | Analytics | Maps SDK identifier; Google requires pseudonymous data to be declared |

- **Ephemeral:** "No" for every type. We have no evidence that any service keeps data only in memory.
- **Shared:** "yes" is the cautious answer. We have no contract that makes these services our processors. Google's exception for actions the user starts might apply, but we do not rely on it.
- **App name and version in requests:** not declared; the page names no type for it.
- **Encrypted in transit:** the app's own requests use HTTPS. The Maps SDK page says nothing about encryption, so confirm this with Google's documentation before answering "Yes".
- **Users can request deletion:** "No" is the cautious answer. We can delete feedback on request, but not data held by the services.
- The policy page must be public, not a PDF, labeled as a privacy policy, name the app or publisher, and give a contact and the retention rule. The outline covers this once the placeholders are filled in.

**Not confirmed:** encryption and deletion for the Maps SDK, how long Photon, OSRM and Google keep requests, and the last part of [Apple's review guidelines](https://developer.apple.com/app-store/review/guidelines/) (rule 5.1.1(i) itself was read).

## Alternatives Considered

| Topic | Alternative | Why not |
| --- | --- | --- |
| Publishing | Pages from `/docs` | Publishes task records and knowledge files as a website |
| Publishing | `gh-pages` branch | The policy would live apart from the code it describes and skip review with it |
| Link | `Linking` on phones too | Leaves the app; nothing gained |
| Dialog | `Alert.alert` on phones, `window.confirm` on web | Less code and native accessibility. But web cannot show "Clear" and "Cancel" (FR-14), and there would be two paths. It is the fallback if the modal fails with VoiceOver |
| Widget state | Read it with `getTimeline()` | iOS only |
| Widget state | Save link trips as recent trips | Changes what the recent list means |
| Widget state | Always show the button | Contradicts AC-9 |
| Phone or web | A second setting beside `setUserAgent` | Two switches for the same fact can disagree |

## Key Boundaries

| Place | Content |
| --- | --- |
| `src/lib/` | `privacy.ts` (addresses), `http.ts` (request settings), texts |
| `src/hooks/` | `use-recent-trips.ts` (clear), `use-widget-trip.ts` (new) |
| `src/components/` | `privacy-link`, `clear-history`, `confirm-dialog`; `button` gains `destructive` |
| `src/widgets/` | `clearTripWidget`; nothing else touches the native widget |
| Storage | new key `widget-trip`; `recent-trips` can be removed; `language` and `tutorial-seen` untouched |
| Native | `app.json` manifest entry only (P2) |

New texts are two new error keys (`openPage`, `clearHistory`) and two new groups (`privacy`, `history`), so they do not overlap with PR #12's text changes.

## Working with PR #12 (sunset theme)
Whichever lands second adapts:

| File | PR #12 | This task | Second one does |
| --- | --- | --- | --- |
| `update.ts`, `update.web.ts` | adds `refreshTripWidget` | adds `clearTripWidget`, return values | keep all functions |
| `index.tsx` | restyles the screen, leaves room beside the heading | adds two components | place them in the new layout |
| `button.tsx` | icon, `onAccent` text | `destructive` | keep both; add the color pair to PR #12's contrast test |
| `result.tsx` | new layout | a few lines around planning and the widget write | keep them |
| `strings.ts`, locales | changes existing groups | new groups | keep both |

**Cleared stays cleared:** PR #12's refresh only calls `reload()`, which redraws the stored data. After a clear, that data is `EMPTY_WIDGET`. `refreshTripWidget` must never call `updateTripWidget` or `noteWidgetTrip`; PR #12's T-12 already says it never writes a trip.

The branch `fix/ios-text-size` may change how modals get their `key`. If it lands first, the dialog follows the pattern then used in `app-header.tsx`.

## Security and Privacy
- Less data leaves the device: no cookies. New contact: GitHub Pages, only when the user taps the link.
- The new storage key holds no trip data.
- The link address is a constant, never built from input.
- The workflow can publish pages but cannot write to the repository.
- Unused Android permissions stay a separate decision, as the requirements say.

## Platform Impact

| Platform | Check on a device |
| --- | --- |
| iOS | AC-8 to AC-13, AC-25 to AC-27; the dialog with VoiceOver and with the largest text; the app manifest contains `1C8F.1` after a new build |
| Android | the same with TalkBack; status bar icons while the dialog is open (Android 12–14, light theme); display size change with the dialog open |
| Web | AC-8, AC-11, AC-28; the link opens a tab, not a popup |

Two extra checks for "cleared stays cleared":
1. **Android:** open a `havatakip://result?trip=…` link, go back, clear, remove the app from memory and reopen it from the recent apps list. Android may deliver the old link again and refill the widget.
2. **Both phones:** with a forecast open, open `havatakip:///`. If this creates a second Plan screen, clear there, go back, and check that the older Plan screen does not show the old list.

Neither was tried. If one fails, report it before fixing.

## Decisions
For `docs/knowledge/decisions.md` at stage 8:
- **Policy pages live in `docs/site/`** and are published by a workflow. The address is part of the released app, so the repository name must stay or a custom domain is needed.
- **The app's own requests use no cookies and no HTTP cache** (task decision 11).
- **"Clear history" also empties the widget.** Code that redraws the widget must never write a trip.
- **Store answers are cautious** (task decisions 5 and 10): when unsure, declare.

## Implementation Plan
One commit per task. Every task ends with lint, typecheck and `npm test`.

| Task | Description | Files (owned) | Depends on | Parallel? | Verifies | Size |
| --- | --- | --- | --- | --- | --- | --- |
| **T-1** | Request settings. The exact-header test changes as AC-18 allows | `src/lib/http.ts`, `tests/http.test.ts` | – | with T-2 | AC-22, AC-23 (auto) | S |
| **T-2** | Policy pages and workflow. **Owner: docs-release-engineer**, because the developer may not write to `docs/site/` or `.github/` | `docs/site/privacy/**`, `.github/workflows/pages.yml` | – | with T-1, T-3 to T-5 | AC-4, AC-20, AC-21, AC-29 (review); AC-14 (manual) | M |
| **T-3** | Texts in 6 languages and the address function | `src/lib/{privacy,strings}.ts`, `src/lib/locales/*.ts`, `tests/privacy-texts.test.ts` | T-1 | with T-2 | AC-5, AC-6 (auto) | S |
| **T-4** | Clear logic: both hooks, widget functions, generation check. The tests use a fake AsyncStorage registered with `registerHooks`, so `render-hook.ts` is unchanged | `src/hooks/{use-recent-trips,use-widget-trip}.ts`, `src/widgets/update.ts`, `src/widgets/update.web.ts`, `src/app/result.tsx`, `tests/fake-async-storage.ts`, `tests/{use-recent-trips,use-widget-trip}.test.ts` | T-3 | with T-2 | AC-7 (auto); basis for AC-9, AC-10 | M |
| **T-5** | Dialog, clear button, link, placed on the Plan screen | `src/components/{confirm-dialog,clear-history,privacy-link,button}.tsx`, `src/app/index.tsx` | T-4 | with T-2 | AC-8 to AC-13 (manual) | M |
| **T-6** | Manifest entry, only if P2 is yes | `app.json`, `tests/app-config.test.ts` | T-5 | no | test for the entry; manifest in a new iOS build (manual) | S |
| **T-7** | Policy page test and inventory test; web export | `tests/{privacy-policy,data-inventory}.test.ts` | T-1 to T-6 | no | AC-1, AC-2, AC-3, AC-19, AC-24 (auto); AC-15, AC-18, AC-28 | S |

- **QA (stage 6):** AC-25 to AC-27 and the two extra checks above.
- **Docs (stage 8):** `release.md` with the store drafts and FR-18 checklist, README, knowledge files (AC-16, AC-17).
- **Requirement coverage:** FR-1–9, 22 → T-2, T-7 · FR-10–12 → T-3, T-5 · FR-13–16 → T-4, T-5 · FR-21 → T-1 · FR-17–20 → stage 8.

**Merge order:** an admin sets the Pages source to "GitHub Actions" before the merge, otherwise the first run fails. FR-21 and the pages merge together, so the policy never describes an app without FR-21.

## Assumptions
- P1 to P5 are answered as recommended.
- Nobody outside the team has a build (G1-c). An older build has no `widget-trip` note, but clearing always resets the widget anyway.
- The Pages address uses the repository name exactly as written, `HavaTakip`.

## Risks and open questions
- **P1 — blocking** for implementation. **P2 — blocking** for T-6 only. **P3 — blocking** for the merge.
- **P4, P5 — non-blocking** now, needed before store submission.
- **Non-blocking:** cookies and cache on Android are unproven until AC-25.
- **Non-blocking:** a `Modal` may behave differently with VoiceOver than expected; the fallback is `Alert` on phones.
- **Non-blocking:** the dependency list in the inventory test also fails for harmless libraries. That is its purpose, but it costs a line per new library.

**Problems found in requirements.md** (none stops the design)
1. The privacy manifest risk names AsyncStorage's `UserDefaults`. Version 2.2.0 does not declare it; the App Group is the real gap (section 6).
2. FR-22 forbids claiming that services protect data. Apple's rule 5.1.1(i) asks the policy to confirm equal protection (P4).
3. FR-5 promises a way to ask for deletion of feedback, but feedback is anonymous. The policy must ask for the message text and date.
4. AC-11 and AC-14 need the published page, which exists only after merging.
5. The Impact table lists no new storage key; `widget-trip` is needed for FR-13.
6. AC-7 cannot run with the current hook test setup alone: AsyncStorage does not load correctly in Node. A fake solves it.

## Knowledge updates proposed
- `architecture.md`: policy address, `widget-trip` key, clear flow, request settings, `docs/site/`.
- `testing.md`: fake AsyncStorage for hook tests; what to do when the inventory test fails.
- `known-issues.md`: the entries in requirements.md, plus the missing extension manifests until the separate task is done.
- `decisions.md`: the four entries under Decisions.

## Handoff notes
- Manager: please open the separate task for the extension manifests if P2 is yes, and name T-2's owner in the ownership table.
- For T-4: in a scratch test outside the repository, a fake AsyncStorage with a delayed first read worked with `renderHook` and today's `useRecentTrips` (1 passed). The clear itself is not written yet.
- I ran no lint, typecheck, build or repository tests. Statements about library behavior come from reading the installed source; the device checks confirm them.
