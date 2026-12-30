# Implementation — 2026-12-23-privacy-policy
- Agent: software-developer · Stage: 5 Implementation · Status: complete (T-1 to T-7)
- Inputs read: task.md, design.md (section 3, plan task T-1), requirements.md (FR-21, FR-23, AC-18, AC-22, AC-23, AC-31), docs/knowledge/testing.md, installed source of expo and react-native; for T-4: design.md (section 4, tests, PR #12, PR #14 and PR #15), requirements.md (FR-13 to FR-16, AC-7, AC-9, AC-10, AC-30), installed source of expo-widgets; for T-3 and T-5: design.md (sections 1, 2, 4, 5), requirements.md (FR-10 to FR-16, FR-24, AC-5, AC-6, AC-8 to AC-13, AC-33), review.md (T-4), the SDK 58 page of expo-web-browser and its installed source, installed source of react-native (Modal) and react-native-web
- Date: 2026-12-29

## Summary
**T-1: request settings and short links**
- `src/lib/http.ts`: `withUserAgent` is now `withAppSettings`. Every request through `request()` has `credentials: 'omit'` and `cache: 'no-store'`, on phones and web. When a User-Agent is set (phones), it also carries the header `Cache-Control: no-store`. On web no header is added, because of CORS. A caller cannot override these settings; no caller tries to.
- `src/lib/maps-link.ts`: `toMapsUrl` refuses `goo.gl` addresses whose path does not start with `/maps/`. They are never requested and give the "no Maps link" error. If the shared text also holds a valid Maps link, that one is used.

Checked in the installed source, not on a device:
- On phones, `fetch` is Expo's, not React Native's, unless `EXPO_PUBLIC_USE_RN_FETCH` is set (`expo/src/winter/runtime.native.ts`). The repository files searched (`app.json`, `app.config.js`, `package.json`, `src/`, `README.md`) do not set it.
- Expo's `fetch` passes `credentials` and the headers to native code and does not pass `cache` (`expo/src/winter/fetch/fetch.ts`, `nativeRequestInit`). So the header is needed.
- With `omit`, iOS sets `httpShouldHandleCookies = false` (`ExpoURLSessionTask.swift`) and Android uses `CookieJar.NO_COOKIES` (`NativeRequest.kt`).

**T-4: clear history, logic only (no texts, no button)**
- `use-recent-trips.ts`: all Plan screens share one list. `useRecentTrips()` returns `{ recent, remember, clear }`. A clear or a new trip makes a load that is still running drop its result. If deleting fails, the list comes back and `clear` returns `false`. `index.tsx` is unchanged.
- `use-widget-trip.ts` (new): the note `widget-trip` (`'0'` or `'1'`) and the queue from design section 4. Only this file writes to the widget.
- `update.ts`, `update.web.ts`: `updateTripWidget` returns whether it wrote; new `clearTripWidget`. In Expo Go and on web neither touches a widget.
- `result.tsx`: notes `widgetClears()` when planning starts and keeps it with the result, so a trip planned before a clear is never written again. The notice from PR #14 is unchanged.

**T-3: texts and page address**
- `src/lib/privacy.ts` (new): `privacyPolicyUrl(language)`. Turkish opens `…/privacy/tr/`, every other language `…/privacy/en/`.
- New text groups `privacy` and `history`, new error keys `openPage` and `clearHistory`, in Turkish, English and Spanish.

**T-5: dialog, clear button, link and search note**
- `confirm-dialog.tsx` (new): one dialog for iOS, Android and web. Title, text and both buttons are in one scrolling box that never grows past the safe area.
- `clear-history.tsx` (new): the button and its dialog. On confirm it closes the dialog, waits for `clearWidgetTrip()`, then runs `clear()` whatever the first returned.
- `privacy-link.tsx` (new): last item on the Plan screen. `openBrowserAsync` on phones, `Linking.openURL` on web. A failure shows `openPage` below the link.
- `button.tsx`: `destructive` style and `testID`.
- `index.tsx`: the search note under the destination field, the clear button beside "Recent searches" or beside the widget line, the error below it, and the link. The button moves to its own line when large text leaves no room.
- The Plan screen now reads the widget note, so without a note the widget is emptied once at start (intended).

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/lib/http.ts` | no cookies, no HTTP cache; comments | T-1 |
| `src/lib/maps-link.ts` | only `goo.gl/maps/` short links | T-1 |
| `tests/http.test.ts` | two tests extended, one new | T-1 |
| `src/hooks/use-recent-trips.ts` | shared list, `clear` | T-4 |
| `src/hooks/use-widget-trip.ts` | new: widget note, queue, clear | T-4 |
| `src/widgets/update.ts`, `src/widgets/update.web.ts` | return values, `clearTripWidget` | T-4 |
| `src/app/result.tsx` | writes the widget through the store, with the clear count | T-4 |
| `tests/fake-async-storage.ts` | new: fake storage and fake widget | T-4 |
| `tests/use-recent-trips.test.ts` | new, 8 tests | T-4 |
| `tests/use-widget-trip.test.ts` | new, 15 tests | T-4 |
| `src/lib/privacy.ts` | new: page address | T-3 |
| `src/lib/strings.ts`, `src/lib/locales/es.ts` | two groups, two error keys | T-3 |
| `tests/privacy-texts.test.ts` | new, 5 tests | T-3 |
| `src/components/confirm-dialog.tsx`, `src/components/clear-history.tsx`, `src/components/privacy-link.tsx` | new | T-5 |
| `src/components/button.tsx` | `destructive`, `testID` | T-5 |
| `src/app/index.tsx` | the new parts placed on the Plan screen | T-5 |

## Tests added or updated
| Test | Proves |
| --- | --- |
| `her servise giden istek … cerezsiz ve onbelleksizdir …` (extended) | AC-22: all six services get `credentials: 'omit'` and `Cache-Control: no-store`; method, body, User-Agent and the callers' headers are unchanged. The exact-header expectation changed, as AC-18 allows |
| `kimlik ayarlanmamissa (web) … cerezsiz ve onbelleksiz gider` (extended) | AC-23: both options are set; no `Cache-Control` or `User-Agent` header |
| `goo.gl linklerinden yalnizca /maps/ ile baslayanlar acilir` (new) | AC-31: other `goo.gl` links send no request and give `noMapsLink`; `goo.gl/maps/abc` is opened |

Run against the old `http.ts` and `maps-link.ts` (in a scratch copy), these three tests fail and the other two in the file pass: `ℹ pass 2`, `ℹ fail 3`.

**T-4**, `use-recent-trips.test.ts` (AC-7):
- a clear empties the list and the storage; `language` and `tutorial-seen` stay;
- two instances: clear in one, `remember` in the other; both show only the new trip and only it is stored;
- a late first load does not bring back cleared trips or replace a new one;
- two trips added from the same old render are both kept;
- failed delete: the list empties at once, comes back, and `clear` returns `false`, also during the first load;
- after a failed read, the next screen tries again.

**T-4**, `use-widget-trip.test.ts` (AC-30, basis for AC-9 and AC-10):
- two instances agree; the note is saved before the widget is written, and the widget is emptied before the note is saved;
- no note: emptied once, not at the next start; a trip from a link survives that step; if emptying fails, the next start tries again;
- note `'0'`, `'1'` or unreadable: the widget is not touched at start;
- a clear wins over a write waiting in the queue, over a write that is saving its note, and over a forecast screen that sends its old trip again;
- the note cannot be saved: the widget is not written; no widget: no button; a failed write or clear keeps the button if a trip may still be there;
- the real `update.ts` with fake native modules (iOS, Android, error, Expo Go) and `update.web.ts`.

**Proof that the T-4 tests can fail** (each change made in a scratch copy; the unchanged copy passed 23 of 23):

| Change | Failing tests |
| --- | --- |
| Old per-screen hook from `8bbca5d`. It has no `clear`, so a simple one was added (empty the list, remove the key) | 7 of 8 in `use-recent-trips.test.ts`, including the two-instance case |
| No clear check in `showTripOnWidget` | 3: waiting in the queue, saving the note, old trip sent again |
| Only the check right before writing removed | 1: saving the note |
| First load ignores the change counter | 2: both late-load tests |
| Widget written before the note | 4, including the order test |
| Failed write always saves `'0'` (the design's wording) | 1: the old trip can still be cleared |

`result.tsx` has no automatic test, because the project has no screen tests. That it passes the right count was checked by reading and typecheck only.

**T-3**, `privacy-texts.test.ts`: the address for each language (AC-5); every new text exists, is not empty and is translated (AC-6); the search note names Photon and the Spanish link says the page is in English; the screen reader name of the clear button starts with its visible text and says what is deleted; both errors show their own text.

**T-5** has no automatic test in the repository, because the project has no screen tests. The web export was driven once in headless Chrome with a throwaway script (Turkish, 375 px wide, dark theme):

| Step | Result |
| --- | --- |
| No recent trips, note `'0'` | no clear button; search note and link are there |
| Clear, then Cancel; clear, then tap outside | dialog closes, `recent-trips` still stored |
| Clear, then confirm | section gone; storage holds only `language`, `tutorial-seen` and `widget-trip` = `'0'` |
| Note `'1'`, no recent trips | widget line and button shown |
| Deleting from storage fails | trip, button and error shown |
| Link | opens `…/privacy/tr/` in `_blank` with `noopener`; if opening throws, the error is shown |
| Dialog text enlarged 3.571 times, 375 x 667 | the box stays inside the screen and scrolls; Cancel can be reached and works |

This is web only. It says nothing about VoiceOver, TalkBack or the native dialog.

## Deviations from the plan
**T-3:** none. The design names the groups and error keys but only some of the texts; the rest are mine.

**T-5:**
1. **Error when nothing is left to show.** If the widget and the list were emptied but the note could not be saved, neither heading applies. The button and the error then stay without a heading, so the user can try again.
2. **`testID` on `Button`**, for the XCUITest checks.
3. **Dialog title in body size (bold)**, so that "temizlensin" fits on one line at the largest text size on a 375 pt wide screen.
4. **A layout view between backdrop and box.** It centres the box and lets touches outside it through to the backdrop. The box is still a sibling of the backdrop, not its child.

**T-1:** none.

**T-4:**
1. **Failed widget write.** Design: when `updateTripWidget` returns `false`, save `'0'`. It also returns `false` on a native error, and then an older trip can still be on the widget; `'0'` would hide the button. So `'0'` is saved only if the widget held no trip before; otherwise the note stays `'1'`. This follows the design's own meaning of the notes. Web and Expo Go behave as designed.
2. **Failed delete during the first load.** The list is still empty then, so there is nothing to bring back. The store reads the storage again instead.
3. **Failed first read.** The next screen that opens tries again, as every screen did before. The design does not mention this case.
4. **Order.** T-4 was done before T-3, as the stakeholder approved. No texts or error keys were added.

The design still fits the code after PR #14: `update.ts` was not changed by it, and `selectedDeparture` is in `index.tsx`, not in `result.tsx`.

## Checks run
### Automated checks (T-5, with T-3)

- Commit: `57507ca` on `feature/privacy-policy-pages`
- Uncommitted changes: 9 uncommitted file(s) included: src/app/index.tsx, src/components/button.tsx, src/lib/locales/es.ts, src/lib/strings.ts, src/components/clear-history.tsx, src/components/confirm-dialog.tsx, src/components/privacy-link.tsx, src/lib/privacy.ts, tests/privacy-texts.test.ts
- Run at: 2026-12-29T14:39:35.402Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.0s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.7s | 141 tests: 141 pass, 0 fail |

**Overall: PASS**

`npx expo export --platform web` into a scratch folder succeeded.

### Automated checks (T-3 alone)

- Commit: `57507ca` on `feature/privacy-policy-pages`
- Uncommitted changes: 4 uncommitted file(s) included: src/lib/locales/es.ts, src/lib/strings.ts, src/lib/privacy.ts, tests/privacy-texts.test.ts
- Run at: 2026-12-29T14:36:35.735Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 0.7s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 141 tests: 141 pass, 0 fail |

**Overall: PASS**

Baseline at `57507ca` before T-3: PASS, 136 tests.

### Automated checks (T-4)

- Commit: `8bbca5d` on `feature/privacy-policy-pages`
- Uncommitted changes: 8 uncommitted file(s) included: src/app/result.tsx, src/hooks/use-recent-trips.ts, src/widgets/update.ts, src/widgets/update.web.ts, src/hooks/use-widget-trip.ts, tests/fake-async-storage.ts, tests/use-recent-trips.test.ts, tests/use-widget-trip.test.ts
- Run at: 2026-12-29T13:48:46.633Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 0.9s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 134 tests: 134 pass, 0 fail |

**Overall: PASS**

Baseline at `8bbca5d` before the change: PASS, 111 tests. `npx expo export --platform web` into a scratch folder also succeeded; the page was not opened in a browser.

### Automated checks (T-1)

- Commit: `474fb98` on `privacy-policy`
- Uncommitted changes: 3 uncommitted file(s) included: src/lib/http.ts, src/lib/maps-link.ts, tests/http.test.ts
- Run at: 2026-12-29T13:04:53.876Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.2s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 93 tests: 93 pass, 0 fail |

**Overall: PASS**

## Rework after review
All four findings of the T-3/T-5 review are fixed. Texts and testIDs are unchanged. Where this section differs from the ones above, this section is current.

| Finding | Change |
| --- | --- |
| 1. Errors not announced | Both errors sit in a view with `accessibilityLiveRegion="polite"` (Android) and are announced with `announceForAccessibility` on iOS, as in `suggest-button.tsx`. A new clear first removes the old error, so a second failure is a new message too; for this, `onDone` became `onFailedChange` |
| 2. "Both run" untested | New `src/hooks/use-clear-history.ts`: `useClearHistory()` returns the function. It is a hook because the React Compiler loader of the hook tests refuses files in `src/hooks/` without a component or hook, and because `clear` is only available through `useRecentTrips()` |
| 3. Untrue widget line | `useWidgetTrip()` also returns `emptied`: the widget was emptied but the note could not be saved. The line is then hidden and the button stays. A new trip on the widget resets it |
| 4. Link error covered | It is now above the link |

**Finding 3, why not only `!clearFailed`:** that state belongs to one screen. A second Plan screen, or one opened again while the app keeps running, would still show the line. `emptied` is in the shared store.

**Limit of finding 3:** after a full restart the app has only the saved note, which still says `'1'`, so the line can appear although the widget is empty. The same is true if the app closed between saving the note and filling the widget, or if the note cannot be read. Clearing again removes it. Only a more careful text ("may be saved") would close this gap.

**Tests added**
- `tests/use-clear-history.test.ts` (3): both succeed, in the right order; the widget fails, the list is still deleted, result `false`; the list fails, the widget is still emptied, result `false`.
- `tests/use-widget-trip.test.ts` (2 added, none changed): `emptied` is set on every screen, also one opened later, and survives another failed try; a new trip resets it.

**Proof that they can fail** (changes made in a scratch copy; the unchanged copy passed 20 of 20):

| Change | Failing tests |
| --- | --- |
| `(await clearWidgetTrip()) && (await clear())` | widget fails |
| Result of the widget ignored | widget fails |
| Result of the list ignored | list fails |
| `emptied` never set | both new widget tests |
| `emptied` lost on a second failed try | the first new widget test |

The web export succeeded and the headless Chrome script was run again: earlier results unchanged, the link error is above the link, and with a note that cannot be saved the line is gone while error and button stay.

**Check on a device:** VoiceOver after a failed clear, because closing the dialog may cut the announcement off; if so, announce after the dialog has closed. TalkBack reads both errors.

### Automated checks (rework)

- Commit: `e18606e` on `feature/privacy-policy-pages`
- Uncommitted changes: 7 uncommitted file(s) included: src/app/index.tsx, src/components/clear-history.tsx, src/components/privacy-link.tsx, src/hooks/use-widget-trip.ts, tests/use-widget-trip.test.ts, src/hooks/use-clear-history.ts, tests/use-clear-history.test.ts
- Run at: 2026-12-29T17:16:24.109Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 2.5s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 2.2s | no errors |
| test | `npm test` | PASS | 0 | 1.9s | 146 tests: 146 pass, 0 fail |

**Overall: PASS**

## T-2: policy pages and workflow
By docs-release-engineer, 2026-12-29. The status line at the top was written before T-2.

| File | Content |
| --- | --- |
| `docs/site/privacy/tr/index.html`, `docs/site/privacy/en/index.html` | The policy. Same structure, ids and external links in both |
| `docs/site/privacy/style.css` | Shared, light and dark, colors from `theme.ts`. On iPhone it follows the text size setting |
| `.github/workflows/pages.yml` | Publishes only `docs/site`, only from `main`, with the safeguards of design section 1 |

**Action SHAs:** all three equal their release tags (`git ls-remote`, 2026-12-29), and these are the newest versions.

**Where the text differs from the documents**

| Point | Document | Page, and why |
| --- | --- | --- |
| Exact coordinates | design: "the points on your route are sent as exact coordinates" | The places and stops go to the route services as coordinates or as a place name (`routing.ts`, `googleRoute`). Points along the route go only to Open-Meteo, rounded (`weather.ts`) |
| Weather requests | FR-3: no moment given | Also sent by the "better departure time" button (`suggest-button.tsx` calls `planTrip`) |
| Language setting | design: "normal request data" includes it | "possibly": Expo's Android `fetch` source adds no language header; iPhone and browsers were not checked |
| Google's map SDK | FR-3: "crash and performance data" | Only crashes. Google's page (updated 2026-12-16) does not name performance data |
| Cache | FR-21 | "ask your device not to keep a copy". This is what `http.ts` does; the effect on Android is unproven until AC-25 |
| Services table | design: "the FR-3 table" | One block per service, because a table does not fit 320 px with large text |

Added beyond the requirements, from the code: "Clear history" does not delete what services already received; we cannot reply to feedback sent from the app; a web reload sends the trip to the web host (requirements, difference 7).

**Checks**
- Script: tags balanced, ids unique, internal links resolve, one `h1`, no script or comment; ids, tags and external links are the same in both pages; all names of AC-3 are present; the three approved paragraphs are word for word in the English page.
- All 10 external addresses answer 200. An HTML5 validator was not run: the installed `tidy` is from 2006 and does not know HTML5.
- Headless Chrome: no horizontal scrolling at 320 and 375 px with text at 16, 32 and 53 px. Light and dark looked at. Lowest text contrast 4.8.
- `pages.yml` parses. The workflow itself was not run; that is possible only on `main`.

**Open**
- **Dates:** both dates are 2026-12-29. Set them to the publishing date before the merge.
- **404:** `/HavaTakip/` and `/HavaTakip/privacy/` have no page. The design names none, so none was added.
- **FOSSGIS:** its [privacy page](https://www.fossgis.de/datenschutzerkl%C3%A4rung/) could be read this time. It gives no retention time for server logs, and says that FOSSGIS cannot offer data processing agreements for its free services. The page states neither; the first remains unconfirmed.
- **Manual:** AC-14 on a phone after publishing; VoiceOver and TalkBack.

### Automated checks (T-2)

- Commit: `bc532e7` on `feature/privacy-policy-pages`
- Uncommitted changes: 4 uncommitted file(s) included: .github/workflows/pages.yml, docs/site/privacy/en/index.html, docs/site/privacy/style.css, docs/site/privacy/tr/index.html
- Run at: 2026-12-29T20:48:58.808Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.2s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.3s | no errors |
| test | `npm test` | PASS | 0 | 0.8s | 146 tests: 146 pass, 0 fail |

**Overall: PASS**

## T-6: iOS privacy manifest
By software-developer, 2026-12-29.

`app.json` now has `1C8F.1` for `UserDefaults` under `ios.privacyManifests`. Nothing else in the file changed: no permission and no `allowBackup` (AC-15).

**Checked in the documentation and the installed source** (no prebuild or iOS build was run)
- Shape: the SDK 58 app config page and `@expo/config-types` agree on `NSPrivacyAccessedAPITypes` with `NSPrivacyAccessedAPIType` and `NSPrivacyAccessedAPITypeReasons`.
- Expo (`@expo/config-plugins`, `ios/PrivacyInfo.js`, `mergePrivacyInfo`) adds the reason to an existing entry of the same type, without duplicates. Other entries stay.
- Expo's iOS template has no manifest. In a clean prebuild Expo therefore writes only `1C8F.1`; `pod install` then adds the reasons of React Native and the pods, including `CA92.1`, and keeps the existing ones (`react-native/scripts/cocoapods/privacy_manifest_utils.rb`).

**Test** in `tests/app-config.test.ts`: the exact entry is in the final app config, and Expo's own merge function keeps `CA92.1` and `C617.1`, also when it runs twice.

**Not in this task:** the widget and share extensions still have no manifest (separate task, design section 6). It blocks the first upload to Apple.

## T-7: policy and inventory tests, web export
By software-developer, 2026-12-29.

**`tests/privacy-policy.test.ts`** (11 tests) parses both pages with happy-dom, which is already a dev dependency:

| Covers | Check |
| --- | --- |
| AC-1 | language, one `h1`, viewport, no script; no file from another site |
| AC-2 | both dates valid, equal in both pages, and the visible date matches `datetime`; no date is hard-coded. Publisher and e-mail present and equal in both pages |
| AC-3 | the eight service names in the services section |
| AC-19 | backups in both sections; Android restore in the deletion section |
| Structure | same elements, ids, section order and external links in both pages; internal links resolve |
| App and pages | the address for every app language is a page in the repository; the language links lead to the address the app uses for the other page; the page quotes the real name of the clear button; the pages name every app language without its own page |

**`tests/data-inventory.test.ts`** (7 tests) reads the code as a syntax tree, so comments do not count. A failure names what is new or gone and says what to update, in which order.

| Guard | Check |
| --- | --- |
| Hosts | every host in `src/` and `modules/` is listed and its service is named in both pages; `http://` and hosts built at run time fail |
| AC-24 | `fetch` only in `http.ts`; other network, browser, map and native module calls only in the known files. A parameter named `fetch` is not counted |
| Storage | the four AsyncStorage keys, each described in both pages, with the number of recent trips taken from `MAX_RECENT`; a key the test cannot read fails; no other storage |
| Packages | the names in `dependencies`; packages used without being listed there |
| Settings | no permission or usage text in `app.json` and `app.config.js`; `allowBackup` not set |
| Location, microphone, native code | no such API in the code; the Swift module has no network, storage, location or microphone code of its own |

**What the inventory test cannot see:** a new field sent to a known service, changed content in the widget or the shared text, and whether the wording is right. Review has to cover these.

**Proof that the tests can fail.** Each break was made in the real file, tested, and undone by writing the previous content back; the diff was identical before and after.

| Test | Breaks that made it fail |
| --- | --- |
| `app-config` | `CA92.1` instead of `1C8F.1` |
| `data-inventory` (19) | new host; `http://`; host built at run time; new short link host; service name removed from a page; `fetch` in `weather.ts`; `globalThis.fetch` in `trip.ts`; `WebSocket`; changed key; computed key; `localStorage`; 5 recent trips; new dependency; import of an unlisted package; location text; Android permission; `allowBackup: false`; `showsUserLocation`; `URLSession` in Swift |
| `privacy-policy` (16) | wrong `lang`; script; second `h1`; date changed in one page; date text unlike `datetime`; e-mail filled in one page only; publisher filled in one page only; service name removed; heading removed in one page; different external link; broken internal link; wrong language link; changed app address; Android restore removed; clear button renamed; `@import` in the CSS |

Correctly still passing: both placeholders filled in on both pages, new dates in both pages, and an address or `fetch()` in a comment.

**Web export** (`npx expo export -p web`, into a temporary folder, now deleted): succeeded. It was served locally and driven once in headless Chrome, with real requests to the public services:

| Step (AC-28) | Result |
| --- | --- |
| Search "Ankara" and "Eskişehir" | suggestions shown; Photon 200 |
| Plan the trip | OSRM 200; 235 km, 2 h 54 min |
| Weather and map | Open-Meteo 200; forecast shown; 9 map tiles loaded |
| Console | empty: no CORS error, no warning |

This build had no `.env`, so Google Routes and feedback were not tried. AC-28 in a normal browser stays a manual check.

**Deviation:** the design wants the test to require both placeholders. As the manager asked, it accepts them or real values, but both pages must match. The test therefore does not stop a release with placeholders; that depends on the checklist in `release.md` (FR-18).

**Pages and app code:** no error found by the tests.

### Automated checks (T-6 and T-7)

- Commit: `0ef979c` on `feature/privacy-policy-pages`
- Uncommitted changes: 4 uncommitted file(s) included: app.json, tests/app-config.test.ts, tests/data-inventory.test.ts, tests/privacy-policy.test.ts
- Run at: 2026-12-29T20:56:16.321Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.3s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.8s | 165 tests: 165 pass, 0 fail |

**Overall: PASS**
## Rework after the whole-branch review
By software-developer, 2026-12-30, for the five findings on `ea7f68f..d195974` in review.md.

| Finding | Change |
| --- | --- |
| Weather gets the start and end | Both pages say so in both places ("Exact coordinates" and the Open-Meteo block) |
| Older iPhone backups | One sentence in the deletion section of both pages, and in FR-5 |
| Changes the inventory test missed | `getResolvedSharedPayloadsAsync` and `useIncomingShare` count as network calls; `RCTAsyncStorageExcludeFromBackup` may not appear in `app.json` or `app.config.js`; addresses without a scheme (`//host`) count as hosts |
| Turkish widget note | "Widget’ta yolculuk bulunabileceğini gösteren bir not", in the page and in the test |
| Harmless text taken for a host | The message of the host check now names `NOT_HOSTS` |

Added beyond the findings: `privacy-policy.test.ts` checks the new weather and iPhone texts in both pages. The dates, the placeholders and the approved services paragraphs are unchanged.

**Proof.** Each break was made in the real file and undone by writing the previous content back.
- Made the tests fail: both sharing functions; the backup key as `false` and `true` in `app.json`, and in `app.config.js`; five forms of an address without a scheme; the old meaning of the widget note; each new page text removed, per language.
- `'trip.title'` still fails, now with the hint to `NOT_HOSTS`. `'a // b'` and `'a//b.c'` pass.

### Automated checks (whole-branch rework)

- Commit: `1734902` on `feature/privacy-policy-pages`
- Uncommitted changes: 4 uncommitted file(s) included: docs/site/privacy/en/index.html, docs/site/privacy/tr/index.html, tests/data-inventory.test.ts, tests/privacy-policy.test.ts
- Run at: 2026-12-29T21:04:41.414Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.5s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.3s | no errors |
| test | `npm test` | PASS | 0 | 0.8s | 171 tests: 171 pass, 0 fail |

**Overall: PASS**

## PR #17 review round (2026-12-30)
By software-developer. T-8, for Baran's comment and AC-34: a failed read of the recent trips could hide "Clear history" while trips were still stored.

**Changes**
- `src/hooks/use-recent-trips.ts`: the shared store (D-017) has a second value, `unread`: the stored list could not be read. It starts when a read fails and nothing changed meanwhile. It ends with a successful read, a new trip or a successful clear. It stays on during a clear and after a failed one, if the list still cannot be read.
- Same file: after a new trip or a successful clear the store counts as loaded, so a later screen does not read again and cannot turn `unread` back on. A read that started during a clear is dropped once the clear succeeds.
- `src/app/index.tsx`: `unread` also shows the block with "Clear history". No new text; with no trips listed, the button stands alone, as after a failed clear.

**Tests** (7 added in `tests/use-recent-trips.test.ts`)
- A failed read reaches all open screens; a later successful read ends it on all of them.
- An empty list that was read does not turn it on.
- A new trip and a successful clear end it, and the next screen does not bring it back.
- A failed clear keeps it on in every render.
- A read that fails after a new trip or a clear, or that started during a clear, does not turn it on.

Proof: in a copy outside the repository, each of the six guards was removed in turn; at least one test failed each time. The button's condition in `index.tsx` has no automatic test (AC-34: by review).

**Deviations:** none.

**Open, non-blocking:** `parseRecent` turns a damaged stored value into an empty list. That counts as a successful read, so `unread` stays off although data is stored. AC-34 covers only failed reads.

### Automated checks (T-8)

- Commit: `9847bb9` on `feature/privacy-policy-pages`
- Uncommitted changes: 6 uncommitted file(s) included: docs/knowledge/known-issues.md, docs/site/privacy/en/index.html, docs/site/privacy/tr/index.html, src/app/index.tsx, src/hooks/use-recent-trips.ts, tests/use-recent-trips.test.ts
- Run at: 2026-12-30T13:04:04.067Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.0s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.8s | 178 tests: 178 pass, 0 fail |

**Overall: PASS**

## Platform notes
All device checks are MANUAL and have not been run.
- iOS and Android: no cookies or cached responses after normal use (AC-25); Google and Apple short links still give the same stops, also from the EU, and feedback still arrives (AC-26). On Android this has only been checked in source code.
- Web: search, route and weather work without a CORS error (AC-28).

T-4, possible now:
- iOS and Android: planning a trip still fills the widget; it shows the new language after a language change; opening a forecast from a `havatakip://result?trip=…` link fills it too.
- iOS and Android, update from a build without the note: the first forecast empties the widget and then fills it; a short empty moment is possible.
- iOS, Android and web: recent trips are still listed after a restart, and a new trip appears at the top.

T-5:
- iOS and Android: AC-8 to AC-10, AC-12, AC-13, AC-33. AC-11 needs the published page; until T-2 is online the link opens a 404, so check only the address and that the form is unchanged afterwards.
- iOS and Android, largest text size: the whole dialog can be scrolled to both buttons; the clear button is not cut off.
- VoiceOver and TalkBack: the first item in the dialog may be the backdrop, read as "Cancel" (same structure as the language menu); check that title, text and both buttons follow, and where the focus goes after closing. When a clear fails, check whether the error is read: on iOS the `alert` role alone may not announce it.
- iOS and Android: after confirming, the section with the dialog disappears while the dialog closes. By source both platforms then close the window; check that the screen accepts touches afterwards.
- Android 12-14, light theme: status bar icons while the dialog is open. Android: change the display size with the dialog open. The Android back button cancels.
- Web: AC-8 and AC-11 in a normal browser.

**Labels and testIDs for XCUITest**

| testID | Element | Label (tr) |
| --- | --- | --- |
| `search-note` | search note | its text |
| `clear-history` | clear button | "Geçmişi temizle: son aramalar ve widget’taki yolculuk" |
| `widget-trip-note` | widget-only line | its text |
| `clear-history-error` | clear error | its text |
| `confirm-dialog` | scrolling box | none |
| `confirm-accept` | confirm button | "Temizle" |
| `confirm-cancel` | cancel button | "Vazgeç" |
| `confirm-backdrop` | area outside the box | "Vazgeç"; use the testID, the label is used twice |
| `privacy-link` | link | "Gizlilik politikası" |
| `privacy-link-error` | link error | its text |

T-4, possible now that T-5 is done: AC-8 to AC-10, AC-27, and the three extra checks in design.md "Platform Impact" (old Android link, second Plan screen, missing note).

T-6 and T-7:
- iOS: after a new build, the app's `PrivacyInfo.xcprivacy` lists both `CA92.1` and `1C8F.1` for `UserDefaults`.
- Web: AC-28 in a normal browser.

## Assumptions
None.

## Risks and open questions
- **non-blocking:** a clear error stays on its Plan screen until the next clear or the next planned trip there, even if history is cleared on a second Plan screen meanwhile.
- **non-blocking:** if `EXPO_PUBLIC_USE_RN_FETCH` is ever set, React Native's fetch polyfill adds a `_=<time>` parameter to GET addresses because of `cache: 'no-store'`. Do not set it without checking the services.
- **non-blocking:** cookies and cached responses from older builds stay on the phone until reinstall (already in requirements.md).

## Knowledge updates proposed
- `docs/knowledge/architecture.md` (widget paragraph): the Forecast screen now writes through `showTripOnWidget` in `use-widget-trip.ts`; new storage key `widget-trip`.
- `docs/knowledge/testing.md` (Hook tests): `tests/fake-async-storage.ts` fakes AsyncStorage and the widget; import it after `render-hook.ts`, and load a fresh copy of a shared store with `?n=`.
- The rest is listed in design.md.

## Handoff notes
- PR #14 does not change the three files of T-1, so no conflict is expected there.
- T-2, T-6 and T-7 add their sections to this file.
- Commit T-3 and T-5 separately: T-3 is the four files in `src/lib/` and `tests/`; T-5 is `src/components/` and `src/app/index.tsx`.
- T-5: call `clearWidgetTrip()`, then `clear()`, both even if the first fails; show the error if either returns `false`. Neither throws. `clearWidgetTrip()` also returns `false` when the widget was emptied but the note could not be saved; trying again is safe.
- PR #12: `refreshTripWidget` must not write a trip, and new code must not call `updateTripWidget` directly.
