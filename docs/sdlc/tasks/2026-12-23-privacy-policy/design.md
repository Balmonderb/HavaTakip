# Design and plan — 2026-12-23-privacy-policy
- Agent: mobile-architect · Stage: 3–4 Design and plan · Status: complete, revised after Baran's review; approved by both stakeholders, except the points marked **open** below
- Inputs read: task.md, requirements.md, AGENTS.md, workflow.md, docs/knowledge/{architecture,testing,decisions,known-issues}.md; the affected files in `src/`, `tests/`, `app.json`, `app.config.js`; PR #12's design.md (`4b933aa`); installed source of expo, expo-web-browser, expo-widgets, expo-router, expo-sharing, async-storage, react-native-maps, react-native-web; the generated `ios/` folder in the main checkout; the official pages listed under "Store answers"; for the revision also Baran's G2 review of PR #10, PR #14 (`e8e4308`), PR #15 (`92ce7ae`), the expo-router source and the pages linked in the text
- Date: 2026-12-29 · Revised: 2026-12-29

## Summary for Baran and balmonderb

**What will be built**
- A privacy policy page in Turkish and one in English, published from this repository.
- A "Privacy policy" link at the bottom of the Plan screen. It opens the page inside the app.
- A "Clear history" button beside "Recent searches". It asks first, then deletes the recent trips and empties the widget.
- The app's own requests stop using cookies and stop leaving copies on the phone.
- Draft answers for the App Store and Google Play privacy forms.
- No new library.

**Changed after Baran's review** (2026-12-29)

Baran approved the design with four changes. All four are made:
1. **Services text:** the sentence "we have no contract with them" is gone. The new text is in section 1. **balmonderb has not agreed to it yet (P4).**
2. **Clear history:** the recent trips now live in one shared place, so a second Plan screen cannot bring them back. The app also notes "the widget holds a trip" *before* it fills the widget, and empties the widget once if it finds no note (section 4).
3. **Publishing:** only `main` can publish the pages, and the workflow's actions are pinned to exact versions (section 1).
4. **Languages:** Turkish, English and Spanish only. The Spanish link opens the English page.

Also added from Baran's list for the stores: only Google **Maps** short links are opened (P7), the "exact coordinates" sentence, and one line about the place search on the Plan screen (P6). The full list is under "Before store submission".

**What is risky**
1. **The page address contains the repository name.** If the repository is renamed after release, the link in installed apps breaks. GitHub does not redirect these addresses.
2. **Apple asks for something we cannot fully promise.** Its rules want the policy to confirm that every service protects data as well as we do. The new text does not confirm this either, so Apple could still object.
3. **Cookies and copies on Android** were only checked in source code. The device test (AC-25) is the first proof.

**Decisions**

| # | Question | Baran | balmonderb | Needed before |
| --- | --- | --- | --- | --- |
| P1 | Approve this design and plan (G2)? | yes, with the four changes | yes, to the first version | done |
| P2 | Add one entry to `app.json` that tells Apple why the app shares storage with its widget, and make a separate task for the widget and share extensions? The separate task blocks the first upload to Apple, TestFlight included | yes to both | yes to both | done |
| P3 | Add a GitHub workflow that publishes only the policy folder? | yes, with safeguards | yes | done; an admin does the settings before merging |
| P4 | Use the new services text in section 1? It is Baran's text with corrections | **open:** please check the corrections | **open** | writing the pages (T-2) |
| P5 | Will the repository keep its name and owner after release? If unsure, use a custom domain before the first release | open | open | store submission |
| P6 | Show one line on the Plan screen: "Place searches are sent to Photon while you type"? Recommended: yes | suggested it (here or in the guide) | **open** | T-3 |
| P7 | Open only `goo.gl/maps/…` instead of every `goo.gl` address? Recommended: yes. Other `goo.gl` links then show "no Maps link found" | suggested it | **open** | T-1 |

The pages go online only after merging, so opening the real page (AC-11, AC-14) is checked right after the merge. Before the merge you check that the link opens the correct address.

---

## Problem Framing
The policy must describe what the code does (FR-1 to FR-9, FR-22) and stay true later (NFR-9). The app needs a link (FR-10 to FR-12), a clear that really clears (FR-13 to FR-16) and cleaner requests (FR-21). The hard parts are:
- knowing whether the widget holds a trip: Android has no way to read it back;
- keeping a cleared trip cleared;
- store forms whose definitions differ.

## Baran's points, checked
Nothing here was run on a phone.

| Point | Result |
| --- | --- |
| Google's terms, section 4.4(b), contain data protection terms | **Confirmed** ([terms](https://cloud.google.com/maps-platform/terms)). If the billing address is in the EEA, [other terms](https://cloud.google.com/terms/maps-platform/eea) apply, with the same rule in 4.5. Both name Google an independent controller, so the policy must not call Google our processor |
| Apple's 5.1.1(i) wants equal protection confirmed | **Confirmed** ([guidelines](https://developer.apple.com/app-store/review/guidelines/)) |
| Suggested text for the services | **Corrected**, see section 1: it left out Open-Meteo and OpenStreetMap, did not fit feedback, and "only what it needs" is not true for Google's map SDK |
| Old trips can be saved again when two Plan screens exist | **Confirmed.** Reproduced in a scratch test with today's hook and two instances: 3 trips were stored after the clear instead of 1. By the expo-router source, a second Plan screen can appear: `havatakip:///` with a forecast open adds one (`shouldPopTo` in `resolveNavigationDestination.js` returns `false` for screens of the root stack) |
| The clear button can be missing while the widget holds a trip | **Confirmed in source.** AsyncStorage leaves itself out of iPhone backups (`RNCAsyncStorage.mm:519-527`); the widget's App Group storage has no such exclusion (`WidgetsStorage.swift`). That a backup really restores it was not tried |
| The share extension reads file dates | **Confirmed.** `ShareIntoViewController.swift:64` calls `removeStaleFiles`, which reads the creation date (`ShareIntoFileStore.swift:31,36`). Apple's text for `C617.1` covers files in the app group container |
| A manual start can publish any branch | **Correct**, with one addition: people with write access could also remove the `if` in their own branch. The environment rule is the real protection; the `if` only avoids mistakes |
| Photon's terms (Baran could not open the site) | **Opened** ([photon.komoot.io](https://photon.komoot.io/)): run by komoot, fair use, no promise of availability, no privacy text. [komoot's policy](https://www.komoot.com/privacy) does not mention Photon |
| OSRM is run by FOSSGIS e.V. and logs requests | **Confirmed** ([about page](https://routing.openstreetmap.de/about.html), to which the OSRM project points for its current server). How long logs are kept: **not confirmed**, because the FOSSGIS site refused our tool |
| The app opens any `goo.gl` address | **Confirmed** (`maps-link.ts:17,199-200`) |
| Repository settings | Pages is off, and actions are not forced to use full SHAs (GitHub API, 2026-12-29) |

## Recommended Design

### 1. Policy pages (FR-1 to FR-9, FR-22)

| File | Address |
| --- | --- |
| `docs/site/privacy/tr/index.html` | `https://balmonderb.github.io/HavaTakip/privacy/tr/` |
| `docs/site/privacy/en/index.html` | `https://balmonderb.github.io/HavaTakip/privacy/en/` |
| `docs/site/privacy/style.css` | shared, light and dark, no external files |

- **Publishing:** new `.github/workflows/pages.yml` uploads only `docs/site`. It runs on pushes to `main` that touch `docs/site/**` and on manual start. One job, no build step, only GitHub's own actions, with `contents: read`, `pages: write`, `id-token: write` and the `github-pages` environment.
- **Safeguards for publishing:**
  - `if: github.ref == 'refs/heads/main'` on the job, so a manual start from another branch does nothing.
  - An admin limits the `github-pages` environment to "Selected branches and tags" with only `main`. This rule is what really stops other branches.
  - Every action is pinned to a full commit SHA, with the version in a comment. Read on 2026-12-29; the docs agent checks them again when writing the file:

    | Action | Version | Commit |
    | --- | --- | --- |
    | `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
    | `actions/upload-pages-artifact` | v5.0.1 | `184611a949513b20f61dfa428290541c8711cfdf` |
    | `actions/deploy-pages` | v5.0.1 | `368f82528645a54fb793d4d04e342629a3f51346` |

    `upload-pages-artifact` calls one more action, which it also pins. Pinned actions do not update by themselves; someone has to do it.
- **In the app:** new `src/lib/privacy.ts` holds the base address and `privacyPolicyUrl(language)`: `tr` gives the Turkish page, everything else the English one.
- **Outline**, same section ids in both languages, because tests use them:

| Section id | Content |
| --- | --- |
| `summary` | FR-2 (a) to (c) |
| `services` | the FR-3 table, app name and version, cookies, exact coordinates, the services text below with links |
| `on-device` | FR-4, including backups |
| `deletion` | FR-5, including Android restore |
| `feedback` | 12 months, who can read it |
| `security` | HTTPS |
| `contact` | contact and publisher |
| `changes` | dates and how changes are announced |

- **Placeholders** are visible text inside `<mark>`.
- **Points the text must get right**, beyond the requirements:
  - Feedback is anonymous, so a deletion request must quote the message and its approximate date. Otherwise nobody can find the row.
  - "Normal request data" includes the phone's language setting.
  - Tapping a marker on the Android map can show Google's own buttons, which open Google Maps with that place (`toolbarEnabled` is on by default).
  - The device also keeps a marker that the widget holds a trip (section 4).
  - **Exact coordinates:** "The app does not read your phone's location. The places you enter and the points on your route are sent as exact coordinates; for the weather they are rounded to about 11 meters." This explains why the store forms list "precise location".
  - **OSRM** is named with its operator, FOSSGIS e.V., and the fact that it saves requests in a log. We do not state for how long until someone has read its privacy page.

**Services text (P4, open: balmonderb has not agreed yet).** English version; the Turkish page says the same:

> The app sends each service what it needs for its task, as listed above. On Android, Google's map software also collects data on its own, as listed above. Each service is responsible for the data it receives and handles it under its own privacy policy: [links]. Feedback is different: we receive and read it, and Google stores it for us.
>
> Place search (Photon, run by komoot), the weather service (Open-Meteo), the OSRM route server (run by FOSSGIS e.V.) and, in the web version, the OpenStreetMap map images are free public services. We use them under their published terms and have no separate data protection agreement with them.
>
> The app includes Google Maps features. Their use is subject to the [Google Maps additional terms](https://maps.google.com/help/terms_maps/) and the [Google Privacy Policy](https://policies.google.com/privacy).

What differs from Baran's text, and why:
- "only what it needs" became "what it needs … as listed above", because Google's map SDK also collects diagnostics.
- Open-Meteo and OpenStreetMap are in the same position as Photon and OSRM.
- For feedback we are the ones who receive the data.
- The last paragraph is new. Google's terms (3.2.2(a)) ask for this notice in the app's terms of service. The app has none, so the policy is the closest place. Whether that is enough was not checked.

Links: [Apple](https://www.apple.com/legal/privacy/), [Google](https://policies.google.com/privacy), [komoot](https://www.komoot.com/privacy), [Open-Meteo](https://open-meteo.com/en/terms), [FOSSGIS](https://www.fossgis.de/datenschutzerklärung), [OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy).

### 2. Privacy link (FR-10 to FR-12)
- New `src/components/privacy-link.tsx`, the last item in the Plan screen's scroll content. One tap from home. It is not repeated in the header or guide.
- **iOS and Android:** `openBrowserAsync` from `expo-web-browser`, already installed. The page opens over the app, so the form keeps its state.
- **Web:** `Linking.openURL`, which opens a tab with `noopener`. `openBrowserAsync` would open a small popup window there.
- **Failure:** Android throws when no browser exists. The component catches this and shows `errorMessage(new UserError('openPage'))` below the link. Offline, the browser shows its own page, which AC-12 allows.
- Role `link`, height at least 48. In Spanish the label itself says that the page is in English.
- **Search note (FR-24, P6 open):** one small line under the destination field: "Place searches are sent to Photon while you type." It is in `index.tsx`, not in `place-input.tsx`, so it appears once and not under both fields.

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
- **Short links (FR-23, P7 open):** `toMapsUrl` in `maps-link.ts` accepts `goo.gl` only when the path starts with `/maps/`. That is the only change needed: `findMapsUrl` uses it, so other `goo.gl` links are never fetched. A path like `/maps/../x` is also refused, because `URL` resolves it first. `maps.app.goo.gl` and `maps.apple` stay as they are. Google says that [Maps links on goo.gl keep working](https://developers.googleblog.com/en/google-url-shortener-links-will-no-longer-be-available/).

### 4. Clear history (FR-13 to FR-16)

**Recent trips: one shared store.** Today each Plan screen keeps its own list, so a second one can write old trips back. In `use-recent-trips.ts`, the list, its change counter and the "already loaded" flag move from the hook into the module. Every `useRecentTrips()` reads them with `useSyncExternalStore` and returns `{ recent, remember, clear }`, where `clear` is `(): Promise<boolean>`.
- The counter increases on `clear` and on `remember`. The first load notes the counter when it starts and drops its result if the counter has changed. So a clear always wins, on every screen.
- `remember` adds to the shared list, never to a copy from an earlier render.
- If a trip is remembered before the first load ends, older trips are still lost from storage, as today.
- The list empties at once. If deleting from storage fails, the list comes back and `clear` returns `false`. A privacy control must not fail silently.

**Does the widget hold a trip?** New `src/hooks/use-widget-trip.ts`, also one shared store:

```ts
useWidgetTrip(): { onWidget: boolean }                              // Plan screen
widgetClears(): number                                              // increases on every clear
showTripOnWidget(timeline, clearsAtStart: number): Promise<void>    // forecast screen
clearWidgetTrip(): Promise<boolean>                                 // clear history
```

The new AsyncStorage key `widget-trip` is the note. It holds no trip data:

| Note | Meaning |
| --- | --- |
| `'1'` | the widget may hold a trip: show the button |
| `'0'` | the app emptied the widget, or never filled it |
| absent | the app does not know: see "No note at start" |

All steps run one after another in a queue, and the first read comes first:
- **Fill:** save `'1'`, then write the widget. If the app closes in between, the button shows although the widget is empty, which is harmless. If the note cannot be saved, the widget is not written.
- **Clear:** empty the widget, then save `'0'`. If the app closes in between, the button stays, which is also harmless.
- **No note at start:** empty the widget once and save `'0'`. If emptying fails, show the button and try again at the next start.
- **Note cannot be read:** show the button and leave the widget alone.

"Start" means the first time the Plan or forecast screen uses the store. A trip opened by a link waits for this step, so the step can never erase the new trip.

**App update without a note.** Suppose someone updates from a version without the note while the widget shows a valid trip. The app cannot tell this from a restored iPhone, so it empties the widget once. The recent trips stay, and opening a forecast fills the widget again. It happens only once, because the note exists afterwards.
- **Recommendation: accept this.** Nobody outside the team has such a version (G1-c), and testers are asked to reinstall. The first store version already has the note.
- **Alternative:** set `'1'` instead and only show the button. It keeps the trip, but every new user would see "Clear history" with nothing to clear, which AC-9 forbids.
- Testers who update instead of reinstalling should expect an empty widget once. This is not a bug.

On iPhone the widget looks empty 1 hour after arrival, but its stored timeline still contains the place names. The button therefore stays available until the user clears. This is intended.

**Widget calls** in `update.ts` and `update.web.ts`:
- `updateTripWidget(...)` returns `true` only when it really wrote to a widget. On web and in Expo Go it returns `false`; the store then saves `'0'`, so the button does not appear there for a widget-only trip.
- New `clearTripWidget()` calls `widget.updateSnapshot(EMPTY_WIDGET)`. The library turns this into a one-entry timeline on iOS, so one line serves both platforms. It returns `false` only on an error.
- Only `use-widget-trip.ts` calls these two functions.

**A cleared trip stays cleared.** `result.tsx` notes `widgetClears()` when it starts planning, keeps it with the result and passes it to `showTripOnWidget`, which compares it again right before writing. Without this, a forecast screen still in memory could write the old trip again, for example after a language change.

**Order on confirm:** close the dialog, call `clearWidgetTrip()`, then `clear()`. Both run even if the first fails. If either part fails, the Plan screen shows `UserError('clearHistory')` and the button stays.

**Tried in a scratch copy** outside the repository, with a fake storage and a fake widget: 6 tests passed (two instances, late load, failed delete, no note at start, order of note and widget, clear while a write waits). This shows that the design works, not that the final code does.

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

- **In this task (T-6, P2: yes):** add `1C8F.1` under `ios.privacyManifests` in `app.json`. Expo merges it with the existing entries.
- **Separate task:** manifests for the two extensions need a config plugin in `app.config.js` and a native build. Both need `1C8F.1`; the share extension also needs the file timestamp reason `C617.1`, because it reads the dates of its own old files. Apple has rejected uploads without required reasons since May 2024, so this blocks the first upload, TestFlight included.

### 7. Keeping policy and code in step (NFR-9)
New `tests/data-inventory.test.ts` fails when something changes that the policy describes. Its message says: update the policy, both store drafts, then this list. It compares fixed lists with:
- the hosts in network code in `src/`, each mapped to the name both policy pages must contain;
- the AsyncStorage keys, including `widget-trip`;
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
| Shared state | React context in `_layout.tsx`, like `LanguageProvider` | Works too, but the widget part is also called outside rendering, and PR #12 changes `_layout.tsx` |
| Shared state | One store for the recent trips and the widget note | Fewer files, but the forecast screen would load the recent trips it does not need, and the hook would do two jobs |
| No note at start | Only show the button | See "App update without a note" |
| Phone or web | A second setting beside `setUserAgent` | Two switches for the same fact can disagree |

## Key Boundaries

| Place | Content |
| --- | --- |
| `src/lib/` | `privacy.ts` (addresses), `http.ts` (request settings), `maps-link.ts` (which short links are opened), texts |
| `src/hooks/` | `use-recent-trips.ts` (shared list, clear), `use-widget-trip.ts` (new, shared note) |
| `src/components/` | `privacy-link`, `clear-history`, `confirm-dialog`; `button` gains `destructive` |
| `src/widgets/` | `clearTripWidget`; nothing else touches the native widget |
| Storage | new key `widget-trip`; `recent-trips` can be removed; `language` and `tutorial-seen` untouched |
| Native | `app.json` manifest entry only (P2) |

New texts are two new error keys (`openPage`, `clearHistory`) and two new groups (`privacy`, `history`), so they do not overlap with the text changes in PR #12 and PR #14.

## Working with PR #12 (sunset theme)
Whichever lands second adapts:

| File | PR #12 | This task | Second one does |
| --- | --- | --- | --- |
| `update.ts`, `update.web.ts` | adds `refreshTripWidget` | adds `clearTripWidget`, return values | keep all functions |
| `index.tsx` | restyles the screen, leaves room beside the heading | adds two components | place them in the new layout |
| `button.tsx` | icon, `onAccent` text | `destructive` | keep both; add the color pair to PR #12's contrast test |
| `result.tsx` | new layout | a few lines around planning and the widget write | keep them |
| `strings.ts`, locales | changes existing groups | new groups | keep both |

**Cleared stays cleared:** PR #12's refresh only calls `reload()`, which redraws the stored data. After a clear, that data is `EMPTY_WIDGET`. `refreshTripWidget` must never call `updateTripWidget` or `showTripOnWidget`; PR #12's T-12 already says it never writes a trip.

## Working with PR #14, PR #15 and the language change
Neither PR was merged on 2026-12-29. Merge `main` into this branch after each step.

**Order:** PR #14, then the small task that removes French, Hindi and Chinese, then T-3 of this task. T-1 and T-2 do not have to wait.

| Change | What to be careful about |
| --- | --- |
| **PR #14** `strings.ts`, `es.ts` | adds texts to existing groups; our groups are new. Do not start T-3 before it is merged |
| **PR #14** `result.tsx` | adds a notice in the header; we change the planning effect and the widget effect. Keep both |
| **PR #14** `index.tsx` | `searchPlaces` now returns `{ place, region }`, and `SuggestButton` has a new prop. Keep both when placing our components |
| **PR #14** `trip-widget.ios.tsx`, `trip-widget.android.tsx` | changes the widget layout, not `update.ts`. Check that `EMPTY_WIDGET` still looks right after a clear (AC-10) |
| **Language task** | removes `fr.ts`, `hi.ts`, `zh.ts` and replaces D-005. Our tests loop over `LANGUAGES` and never list the languages, so they fit any order |
| **PR #15** | text size also updates on iOS now. Use `ThemedText` in the dialog, the link and the button. The rule for modals does not change: `key={scale}` on Android only. No file is shared with this task |

## Security and Privacy
- Less data leaves the device: no cookies. New contact: GitHub Pages, only when the user taps the link.
- The new storage key holds no trip data.
- Fewer links are opened: `goo.gl` only for Maps (FR-23).
- The link address is a constant, never built from input.
- The workflow can publish pages but cannot write to the repository. Only `main` can publish.
- Unused Android permissions stay a separate decision, as the requirements say.

## Platform Impact

| Platform | Check on a device |
| --- | --- |
| iOS | AC-8 to AC-13, AC-25 to AC-27; the dialog with VoiceOver and with the largest text; the app manifest contains `1C8F.1` after a new build |
| Android | the same with TalkBack; status bar icons while the dialog is open (Android 12–14, light theme); display size change with the dialog open |
| Web | AC-8, AC-11, AC-28; the link opens a tab, not a popup |

Two extra checks for "cleared stays cleared":
1. **Android:** open a `havatakip://result?trip=…` link, go back, clear, remove the app from memory and reopen it from the recent apps list. Android may deliver the old link again and refill the widget.
2. **Both phones:** with a forecast open, open `havatakip:///`. By the router's source this adds a second Plan screen. Clear there, go back twice, and check that the older Plan screen shows no old list. Then plan a trip there and check that only this trip is listed.

A third check, for the missing note: with a development build, remove `widget-trip` from the app's storage while the widget shows a trip, and start the app. The widget must be empty. A real restore from an iPhone backup is better, but needs a second phone or a reset.

None of these was tried. If one fails, report it before fixing.

## Decisions
For `docs/knowledge/decisions.md` at stage 8:
- **Policy pages live in `docs/site/`** and are published by a workflow. The address is part of the released app, so the repository name must stay or a custom domain is needed.
- **The app's own requests use no cookies and no HTTP cache** (task decision 11).
- **"Clear history" also empties the widget.** Code that redraws the widget must never write a trip. Only `use-widget-trip.ts` writes to it, and it saves the note first.
- **State shared by screens lives in one store**, not per screen, when it is also saved on the phone (recent trips, widget note).
- **Store answers are cautious** (task decisions 5 and 10): when unsure, declare.

## Implementation Plan
One commit per task. Every task ends with lint, typecheck and `npm test`.

| Task | Description | Files (owned) | Depends on | Parallel? | Verifies | Size |
| --- | --- | --- | --- | --- | --- | --- |
| **T-1** | Request settings; only `goo.gl/maps/` links (P7). The exact-header test changes as AC-18 allows | `src/lib/{http,maps-link}.ts`, `tests/http.test.ts` | P7 for the link part | with T-2 | AC-22, AC-23, AC-31 (auto) | S |
| **T-2** | Policy pages and workflow. **Owner: docs-release-engineer**, because the developer may not write to `docs/site/` or `.github/` | `docs/site/privacy/**`, `.github/workflows/pages.yml` | P4 for the services text | with T-1, T-3 to T-5 | AC-4, AC-20, AC-21, AC-29, AC-32 (review); AC-14 (manual) | M |
| **T-3** | Texts in Turkish, English and Spanish, and the address function | `src/lib/{privacy,strings}.ts`, `src/lib/locales/es.ts`, `tests/privacy-texts.test.ts` | T-1; PR #14 and the language task merged; P6 | with T-2 | AC-5, AC-6 (auto) | S |
| **T-4** | Clear logic: both shared stores, widget functions, check before writing. The tests use a fake AsyncStorage and a fake widget, both in `fake-async-storage.ts` and registered with `registerHooks`, so `render-hook.ts` is unchanged | `src/hooks/{use-recent-trips,use-widget-trip}.ts`, `src/widgets/update.ts`, `src/widgets/update.web.ts`, `src/app/result.tsx`, `tests/fake-async-storage.ts`, `tests/{use-recent-trips,use-widget-trip}.test.ts` | T-3 | with T-2 | AC-7, AC-30 (auto); basis for AC-9, AC-10 | M |
| **T-5** | Dialog, clear button, link and search note (P6), placed on the Plan screen | `src/components/{confirm-dialog,clear-history,privacy-link,button}.tsx`, `src/app/index.tsx` | T-4 | with T-2 | AC-8 to AC-13, AC-33 (manual) | M |
| **T-6** | Manifest entry (P2: yes) | `app.json`, `tests/app-config.test.ts` | T-5 | no | test for the entry; manifest in a new iOS build (manual) | S |
| **T-7** | Policy page test and inventory test; web export | `tests/{privacy-policy,data-inventory}.test.ts` | T-1 to T-6 | no | AC-1, AC-2, AC-3, AC-19, AC-24 (auto); AC-15, AC-18, AC-28 | S |

**Tests in T-4**
- `use-recent-trips.test.ts`: **two hook instances**: clear in one, `remember` in the other; only the new trip is stored and both show the same list. Also the late first load, a failed delete, and `language` and `tutorial-seen` unchanged.
- `use-widget-trip.test.ts`: two instances agree; the note is saved before the widget is written; no note: the widget is emptied once and not at the next start; note `'0'` or `'1'`: the widget is not touched at start; a clear wins over a write that is waiting; the note cannot be saved: the widget is not written.
- Module state stays between tests, so each test loads a fresh copy (`import` with a different `?n=`).
- `useWidgetTrip` must return an object. When it returned only a boolean, React Compiler had nothing to optimize and `render-hook.ts` stopped with "derlemedi".

- **QA (stage 6):** AC-25 to AC-27 and the three extra checks above.
- **Docs (stage 8):** `release.md` with the store drafts and FR-18 checklist, README, knowledge files (AC-16, AC-17).
- **Requirement coverage:** FR-1–9, 22 → T-2, T-7 · FR-10–12, 24 → T-3, T-5 · FR-13–16 → T-4, T-5 · FR-21, 23 → T-1 · FR-17–20 → stage 8.

**Merge order:** before the merge, an admin sets the Pages source to "GitHub Actions" (otherwise the first run fails) and checks that the `github-pages` environment allows only `main`. FR-21 and the pages merge together, so the policy never describes an app without FR-21.

## Before store submission
Baran's list. None of it blocks the code. "In this task" is a recommendation.

| Item | Needs code? | In this task? | Owner |
| --- | --- | --- | --- |
| Open only `goo.gl/maps/` links, so FR-3 is true | yes, one condition and a test | **yes**, T-1 (P7). Small, and the policy is wrong without it | software-developer |
| Explain "precise location": coordinates are sent exactly | no, policy text | **yes**, T-2. Same page, no extra cost. Baran's sentence needed one correction: weather points are rounded to about 11 m | docs-release-engineer |
| Name FOSSGIS e.V., link its policy, say that it logs requests | no, policy text | **yes**, T-2 | docs-release-engineer |
| Say near the field that the search text is sent while typing | yes, one text and one line | **yes**, T-3 and T-5 (P6) | software-developer |
| Read each service's privacy policy, FOSSGIS and Google first | no | no; a person has to do it | Baran or balmonderb, to be named |
| Name who deletes the feedback after 12 months | no | the checklist line is in `release.md` (FR-18); the name is missing | balmonderb and Baran |
| KVKK and GDPR sections: legal basis, rights, countries | no, policy text | no; after legal advice, as a separate change to the pages | balmonderb and Baran, with a lawyer |
| Manifests for the widget and share extensions | yes, native config | no; separate task (P2) | software-developer |

## Assumptions
- P4, P6 and P7 are answered as recommended. If P6 is no, FR-24 and AC-33 are dropped. If P7 is no, FR-23 and AC-31 are dropped and the policy says that any `goo.gl` link is opened.
- Nobody outside the team has a build (G1-c), so emptying the widget once after an update affects only testers.
- The Pages address uses the repository name exactly as written, `HavaTakip`.

## Risks and open questions
- **P4 — blocking** for the services text in T-2. **P6 — blocking** for T-3. **P7 — blocking** for the link part of T-1.
- **P5 — non-blocking** now, needed before store submission.
- **Non-blocking:** the FOSSGIS privacy page and its log retention were not read.
- **Non-blocking:** Google's terms also say that personal data of European users must not be given to Google by the app's operator (4.4(c)(ii)). Whether typed places count is a legal question for the same advice as KVKK and GDPR.
- **Non-blocking:** Open-Meteo's free service is for non-commercial use only. Ads or subscriptions in the app would need a paid plan.
- **Non-blocking:** cookies and cache on Android are unproven until AC-25.
- **Non-blocking:** a `Modal` may behave differently with VoiceOver than expected; the fallback is `Alert` on phones.
- **Non-blocking:** the dependency list in the inventory test also fails for harmless libraries. That is its purpose, but it costs a line per new library.

**Problems found in requirements.md** (none stops the design)
1. The privacy manifest risk names AsyncStorage's `UserDefaults`. Version 2.2.0 does not declare it; the App Group is the real gap (section 6).
2. FR-22 said that the policy must not claim a contract with any service. That is wrong for Google; corrected in this revision (P4).
3. FR-5 promises a way to ask for deletion of feedback, but feedback is anonymous. The policy must ask for the message text and date.
4. AC-11 and AC-14 need the published page, which exists only after merging.
5. The Impact table lists no new storage key; `widget-trip` is needed for FR-13.
6. AC-7 cannot run with the current hook test setup alone: AsyncStorage does not load correctly in Node. A fake solves it.

## Knowledge updates proposed
- `architecture.md`: policy address, `widget-trip` key, clear flow, request settings, `docs/site/`.
- `testing.md`: fake AsyncStorage and widget for hook tests, fresh module copies, hooks must return something React Compiler can optimize; what to do when the inventory test fails.
- `known-issues.md`: the entries in requirements.md, plus the missing extension manifests until the separate task is done.
- `decisions.md`: the five entries under Decisions.

## Handoff notes
- Manager: please open the separate task for the extension manifests (`1C8F.1` for both, `C617.1` for the share extension), and update task.md: P1 to P7, the G2 row, decision 1 (three languages), and the ownership table (T-1 now also owns `src/lib/maps-link.ts`; T-3 owns `es.ts` only).
- Manager: ask balmonderb about P4, P6 and P7, and ask Baran to check the corrections to the services text.
- I ran no lint, typecheck, build or repository tests; only the scratch tests named in section 4. Statements about library behavior come from reading the installed source; the device checks confirm them.
