# Requirements — 2026-12-23-privacy-policy
- Agent: requirements-analyst · Stage: 2 Requirements · Status: complete, approved at G1 on 2026-12-28
- Inputs read: task.md, AGENTS.md, README.md, docs/knowledge/decisions.md, known-issues.md, testing.md, architecture.md, docs/sdlc/workflow.md, docs/HavaTakip-PRD.docx, docs/HavaTakip-UX-Flow-Spec.docx, src/lib/{places,routing,weather,maps-link,feedback,widget-data,shared-inbox,history,http,trip-text,strings}.ts, src/lib/locales/*.ts, src/hooks/{use-recent-trips.ts,use-language.tsx,use-tutorial.ts}, src/app/{index,result}.tsx, src/components/{app-header,feedback-button,route-map,route-map.web}.tsx, src/widgets/update*.ts, modules/apple-routing/ios/AppleRoutingModule.swift, app.json, app.config.js, package.json; for the revision also src/widgets/update.ts, the installed packages cited below and the Google pages linked below; for the cookie and cache revision also Baran's review of c44d310, src/lib/http.ts and tests/http.test.ts on PR #11 (1b14059), src/app/handle-share.tsx, src/components/place-input.tsx, and the findings of four specialists passed on by the manager
- Date: 2026-12-23 · Revised: 2026-12-26, 2026-12-27, 2026-12-29 (twice; the second time by the mobile-architect, after Baran's design review)

## Changed in this revision
**2026-12-29, after Baran's design review (G2).** Details and evidence are in design.md. balmonderb agreed to P4, P6 and P7; Baran still checks the corrected services text (P4).
- **Services text** (FR-22, AC-29): no longer says that we have no contract with any service, because Google's terms are one. *P4.*
- **Clear history** (FR-13, AC-7, new AC-30): a clear holds on every open Plan screen, and the app empties the widget once if it does not know what the widget holds.
- **Three languages** (Scope, FR-11, NFR-6, AC-5, AC-6, AC-11): Turkish, English and Spanish, as agreed on PR #12.
- **Publishing** (FR-1, FR-18, new AC-32): only from `main`, with pinned actions.
- **Before the stores** (FR-2, FR-3, FR-18): exact coordinates explained, FOSSGIS e.V. named. New FR-23 with AC-31 (only `goo.gl/maps/` links; P7) and FR-24 with AC-33 (a line about the place search; P6).

**2026-12-29:** Baran approved G1 (`e006295`) and asked for two corrections, both made: a new modal also needs `onShow={useModalStatusBar()}` (FR-14), and PR #11 is merged (difference 12).

Second revision of 2026-12-27, after Baran's review of `c44d310`. They found two gaps, and both are real.
- **Cookies:** Google and Apple set cookies on the app's requests, and the phone sends them back later. The earlier text did not mention this.
- **Temporary copies:** the phone keeps service responses, with search texts and coordinates, in a cache. "Clear history" does not remove them.
- **Proposed fix:** the app stops using cookies and stops caching its own requests (FR-21). The policy then describes the app after the fix.
- **Inventory corrected:** differences 4 and 7 were incomplete or wrong. Differences 13 and 14 are new.
- **Policy text corrected:** FR-2 to FR-5. New FR-22 covers how long feedback is kept, security and third parties.
- **Store drafts corrected:** FR-17 and FR-20 now include search history. FR-20 no longer allows "no identifiers".
- **Also changed:** Scope, FR-13 (the clear control also shows when only the widget holds a trip), FR-14, FR-18, NFR-4, NFR-9, AC-4, AC-7, AC-15, AC-16, AC-9, AC-18, AC-21. New: AC-22 to AC-29.

## Decided at G1
Both stakeholders agreed to every recommendation below: balmonderb on 2026-12-27, including the clear control for a widget-only trip (FR-13), and Baran on 2026-12-28. Nobody outside the team has a build (G1-c). The table shows the questions as they were asked.

| # | Question | Recommendation | Who | Blocking? |
| --- | --- | --- | --- | --- |
| G1-a | Fix cookies and cache in code (FR-21), or keep the behavior and disclose it? | **Fix in code.** It is a small change in one function and keeps the policy simple. If you choose disclosure, FR-3 to FR-5, FR-17, FR-20 and AC-22 to AC-27 change | Baran (balmonderb agreed) | yes |
| G1-b | How long is feedback kept, and who can read it? | Delete it **12 months** after it arrives. Only the people who run the app can open the form's answers. Someone must do the deletion, because Google Forms does not do it by itself | Baran (balmonderb agreed) | yes |
| G1-c | Did anyone outside the team get a build? | balmonderb says **no**: testers uninstall and reinstall, and no cleanup code is written. If yes, the policy needs a sentence about older versions, or the app needs cleanup code | Baran (balmonderb answered) | no, but answer before release |
| G1-d | Decision 9: keep Android backups on and explain them in the policy? | **Yes** | Baran (balmonderb confirmed) | yes |
| G1-e | Decision 10: include the Google Play Data safety answers in this task? | **Yes** | Baran, who asked for it (balmonderb confirmed) | yes |

## Earlier revisions
**Revision 2026-12-26** (Baran's review of PR #10):
1. **Backups:** the policy no longer claims that stored data never leaves the device or that uninstalling deletes everything. Changed: FR-4, FR-5, AC-4; new AC-19.
2. **Google Play:** added as a release target beside the App Store. Changed: FR-2(a), FR-3 (what Google's map SDK collects on Android), FR-17, FR-18, FR-19, AC-16, AC-17; new FR-20, AC-20.
3. **Clear during the first load:** a clear now wins over a load that is still running. Changed: FR-13, AC-7.

Outcome, Current behavior, Scope, NFR-1, NFR-5, NFR-9, AC-15, Impact, Conflicts, Assumptions, Risks, Knowledge updates and Handoff notes follow these changes. All other requirements and numbers are unchanged.

**Revision 2026-12-27** (balmonderb, from the review of PR #11; edited by the manager):
4. **App version in service requests:** once PR #11 is merged, the app sends its name and version to every service it calls itself, not only with feedback. Changed: FR-3, FR-17, FR-20, Impact, Assumptions; new difference 12, AC-21.

## Outcome
People who install HavaTakip (and the App Store and Google Play reviewers) need to know, in plain words, what the app does with their data before and after they use it. A public privacy policy in Turkish and English that matches the code, a link to it inside the app, and a way to delete the stored trip history give users that knowledge and control. They also meet the stores' requirements before submission: a privacy policy URL plus accurate App Privacy answers (Apple) and Data safety answers (Google Play).

## Current behavior
- **No policy and no in-app link.** Nothing in `src/` opens a web page: there is no `expo-web-browser` or `Linking` import, though `expo-web-browser` ~58.1.0 is installed (`package.json:22`). There is no settings screen. The home screen has the form, the recent list (`src/app/index.tsx:212-235`), the Maps link box, and two floating buttons (suggest, feedback: `index.tsx:255-264`). The header has help (?) and the language menu (`src/components/app-header.tsx`).
- **History.** `useRecentTrips` (`src/hooks/use-recent-trips.ts`) keeps the last 3 trips under AsyncStorage `recent-trips`: origin and destination with name and coordinates, via stops (coordinates and optional query text), and avoid options. Times are not stored (`src/lib/history.ts:6`). The hook only reads and writes. It has no clear function, so today the only way to delete history is to uninstall the app or clear its data in the system settings (site data on web), and on Android a backup can bring it back after a reinstall (difference 10).
  The first load has no guard: a `getItem` result that arrives late always replaces the list (`use-recent-trips.ts:12-16`).
- **Settings in storage.** `language` (`use-language.tsx:7`) and `tutorial-seen` (`use-tutorial.ts:4`).
- **Widget.** After each result, `result.tsx:65` sends `widgetTimeline(points, tripTitle(request), t)`. The title is "origin → destination" place names (`trip-text.ts:6`), plus the departure day and time and up to 5 weather rows. iOS stores a timeline that switches to `EMPTY_WIDGET` 1 hour after arrival (`widget-data.ts:75`). Android stores only a snapshot (`src/widgets/update.ts:15`), so the last trip's place names **stay on the home screen indefinitely** until another result opens (README "Widget" confirms). There is no widget on web (`update.web.ts`).
- **Network.** All `src/lib` requests go through `request()` (`http.ts:14`). The app's own code has no accounts, analytics, crash reporting, ads, location permission or location API, and no microphone or speech. I verified this by grepping `src/`, `modules/`, `app.json` and `package.json`. This does not hold for the whole Android build: Google's map SDK sends its own diagnostics (difference 11).

### Verification of the manager's data inventory (task.md)
The original inventory is correct, with these differences and additions (10 and 11 added 2026-12-26; 12 to 14 added 2026-12-27):
1. **Feedback sends more than "app version".** The `version` field is `` `${appVersion} (${Platform.OS} ${Platform.Version})` `` (`src/components/feedback-button.tsx:42`). Google Forms therefore also receives the **OS name and OS version**. The PRD ("Feedback sends only the message, its type, the app version and the date") and README "Geri bildirim" also leave this out. See Conflict C-1.
2. **Android widget does not clear itself.** The inventory says "widget snapshot of the current trip". On Android it is really the *last* trip and stays visible with place names and time. On iOS it empties 1 h after arrival. This affects FR-15.
3. **Apple receives address text too.** It gets more than coordinates: when a stop came from a link with only a name, `MKLocalSearch.naturalLanguageQuery` sends that text to Apple (`AppleRoutingModule.swift:79-80`). The inventory says this; I confirmed it. Google Routes likewise receives `address: query` (`routing.ts:71`) and the API key in a header (`routing.ts:79`).
4. **Shared links.** Only links whose host is in `SHORT_HOSTS` (`maps.app.goo.gl`, `goo.gl`, `maps.apple`, `maps-link.ts:17`) are fetched. Full links are parsed on the device with no request. The fetch follows redirects and reads the page (`maps-link.ts:200-210`), so Google or Apple sees a normal web request from the device. Today both also set cookies on it (difference 13).
5. **Share sheet (not in the inventory).** "Share" sends a text summary with place names and times through the OS share sheet (`result.tsx:100-102`). It leaves the device only to the app the user picks, by the user's action. The policy should say so.
6. **Web storage.** On web, AsyncStorage keeps the same keys in the browser's local storage. Web is not a release target (D-004), but the policy text "stored on your device" stays true.
7. **Shared text and trip data (corrected).** The route cache (`routing.ts:226-240`) is only in memory and is gone when the app closes. The rest is not only in memory:
    - **Shared text on iOS:** `expo-sharing` stores it in the App Group `UserDefaults` until the app reads and clears it (`src/app/handle-share.tsx`). It stays there if the app does not finish opening; one such link was found on a simulator. An iPhone backup may include it.
    - **Web:** the trip is in the page address (`/result?trip=…`), so it stays in the browser history, and a reload sends it to the web host.
    - **Service responses:** the phone caches them today (difference 14).
8. **Feedback form settings matter.** "Not linked to identity" holds only while the Google Form keeps "collect email addresses" off and does not require sign-in (README "Geri bildirim" step 3). The app cannot enforce this; see Risks.
9. **Feedback may be off.** When `EXPO_PUBLIC_FEEDBACK_FORM_URL` is missing or invalid, the feedback button shows "not configured" and sends nothing (`feedback-button.tsx:36`). A release build must have the form configured, because the policy offers the form as a contact channel.
10. **OS backups can copy the stored data.** The app sends it nowhere, but the phone's own backup may include it:

    | | Android | iOS |
    | --- | --- | --- |
    | `recent-trips`, `language`, `tutorial-seen` | Included. Auto Backup is on: `app.json` does not set `allowBackup` and Expo defaults it to `true` (`@expo/config-plugins/build/android/AllowBackup.js:37`). AsyncStorage is a database, which is backed up by default | Not included. AsyncStorage 2.2.0 excludes its folder from backup by default (`RNCAsyncStorage.mm:519-527`), and `app.json` does not override it |
    | Widget's last trip | Included (SharedPreferences, `WidgetsStorage.kt:35`) | Possibly included (App Group `UserDefaults`, `WidgetsStorage.swift:3`; no exclusion) |

    [Android Auto Backup](https://developer.android.com/identity/data/autobackup) stores the data in the user's own Google Drive, keeps only the latest backup and restores it on reinstall. So trips can come back after an uninstall and reinstall, and a trip cleared in the app can stay in the last backup until the next one replaces it.
11. **Google's map SDK on Android collects its own data.** By [Google's disclosure](https://developers.google.com/maps/documentation/android-sdk/play-data-disclosure), it automatically collects device and OS details (OS version, device name, model, brand, form factor, SDK version), stack traces and crash metrics, the IP address, and a pseudonymous SDK identifier used to count daily active users. It also collects map interactions (panning, zooming) when the camera APIs are used, which the app does (`route-map.tsx:29`, `fitToCoordinates`).
12. **The app names itself to the services it calls (PR #11, merged on 2026-12-28).** On iOS and Android, every request sent through `request()` carries the header `User-Agent: HavaTakip/<app version>` (`src/lib/http.ts` and `src/app/_layout.tsx`). Photon refuses Android's default identity, so place search on Android needs it.
    - **Receives it:** Photon, Google Routes, OSRM, Open-Meteo, Google Forms, and Google or Apple when a shortened Maps link is opened.
    - **Does not:** Apple MapKit and the map displays, which do not use `request()`; and the web version, where the browser sends its own identity.
    - The header holds only the app name and version: no device, OS, user or install identifier. It is the same for everyone on the same version.
13. **Cookies.** `request()` does not set `credentials`, and Expo's `fetch` then uses `include` (`expo/src/winter/fetch/fetch.ts:77`).
    - **Today:** cookies are stored on the phone and sent back. Google sets `NID`, seen in response headers; Google says it can use `NID` for ads in its own services. Apple also sets cookies: a simulator held `analytics`, `shld-id` and `mp_shld_btm` from maps.apple.com. The same Google cookie can go with a short Maps link and later with feedback, so Google could connect the two.
    - **After FR-21:** the app's own requests neither send nor store cookies. The map components and the browser are not covered.
14. **HTTP cache.** Service addresses contain the search text (Photon), the stop coordinates (OSRM) and the route points (Open-Meteo).
    - **Today:** responses are stored on the phone with their addresses. An iOS simulator held 83 of them on disk, the oldest from 2026-12-12: 39 Open-Meteo, 33 Photon, 7 OSRM, 4 maps.apple. On Android, the source code shows a disk cache in `cache/http-cache`; this was not checked on a device. "Clear history" would not remove these copies.
    - **After FR-21:** new responses are not written to the cache. Copies made by an older version stay until the system removes them or the app is uninstalled.

## Scope
In scope:
- Public privacy policy pages in Turkish and English, static, published with GitHub Pages from this repository.
- An in-app link to the policy, labeled in Turkish, English and Spanish, on iOS, Android and web.
- A "clear history" control that deletes the recent trips (and resets the widget, FR-15).
- New strings in `src/lib/strings.ts` (tr, en) and `src/lib/locales/es.ts`. A separate task removes fr, hi and zh first.
- Only `goo.gl/maps/` short links are opened (FR-23), and one line about the place search on the Plan screen (FR-24).
- The App Privacy (Apple) and Data safety (Google Play) answers as release deliverables (drafts, to be confirmed at stage 3).
- Two settings on the app's own requests: no cookies and no HTTP cache (FR-21, proposed).
- Release checklist blockers for the placeholders; README and knowledge updates (stage 8).

Out of scope:
- A policy page in Spanish (later; Spanish links to English).
- Removing fr, hi and zh from the app (separate task).
- KVKK and GDPR sections (after legal advice).
- Changes to what the app sends, except the two request settings in FR-21 and the link rule in FR-23. No service is added or removed, and the feedback payload is unchanged.
- Code that deletes cookies or cached responses left by older versions (G1-c). JavaScript cannot clear the HTTP cache without a new dependency.
- A settings screen, account, consent banner or analytics.
- Enabling GitHub Pages and entering answers in App Store Connect and Google Play Console (stakeholder manual steps).
- Turning off Android backups (`allowBackup: false`); see Risks.
- Voice input (closed PR #5); see FR-19.

## Functional requirements
Policy content and publishing
- **FR-1** The repository contains a privacy policy page in Turkish and one in English, with the same content, published by GitHub Pages from this repository at stable public HTTPS URLs. The URLs are defined in one place in the app code. Only the `main` branch can publish them, and the publishing workflow uses actions pinned to full commit SHAs.
- **FR-2** The policy matches the verified inventory above and states in plain words:
  - (a) no account or sign-in; no advertising or tracking, and no data sold or shared for advertising; the app itself adds no analytics or crash reporting. This last claim is limited to the app's own code and points to what Google's map SDK collects on Android (FR-3);
  - (b) the app does not ask for and does not use the device location, and places are typed in, come from a shared Maps link, or come from a link that opens the app with a trip (`havatakip://result?trip=…`, which plans the trip at once). It adds that the places the user enters and the points on the route are sent as exact coordinates, rounded to about 11 m for the weather;
  - (c) the app does not use the microphone or speech;
  - (d) for each third-party service, what it receives and when (FR-3);
  - (e) what stays on the device (FR-4) and how to delete it (FR-5);
  - (f) contact (FR-6); (g) publisher (FR-7); (h) effective date (FR-8); (i) how changes are announced (FR-8);
  - (j) the app's own requests use no cookies (FR-21). This must not be said of the map components or the browser;
  - (k) how long feedback is kept, security and third parties (FR-22).
- **FR-3** The third-party section names each receiver, its purpose, the data sent and when, and that each request also exposes the device's IP address and normal request data to that service. It also says that on iPhone and Android the app sends its **name and version** with every request it makes itself, that is to Photon, Google Routes, OSRM, Open-Meteo, Google Forms and the opened Maps links, and that this does not identify the user or the device (difference 12). The receivers:
  - Photon (komoot), place search: the search text and language. The text is sent **while the user types**, after 3 characters and a 0.4-second pause. Place names from shared links are also sent when the link has no coordinates;
  - routing in general: it runs when the user plans a trip, and also earlier, while the form shows the travel time or compares departure times;
  - Apple MapKit (iOS), routing: stop coordinates or place text, departure time, avoid tolls and highways;
  - Google Routes API (only if the build has a key): the same, plus avoid ferries;
  - OSRM public server, run by FOSSGIS e.V., routing: stop coordinates. The operator saves requests in a log ([about page](https://routing.openstreetmap.de/about.html)). It is the main router on Android when the build has no Google Routes key, and otherwise the fallback;
  - Open-Meteo, weather: route points rounded to about 11 m, and the time window. Open-Meteo says its server logs may contain coordinates and are deleted after 90 days ([terms](https://open-meteo.com/en/terms));
  - map display: Apple Maps (iOS), Google Maps (Android), OpenStreetMap tiles (web), which receive the visible map area;
  - Google Maps SDK (Android only), in addition: device and OS details, crash and performance data from the SDK, the IP address, a pseudonymous identifier that Google uses to count users of the SDK, and map interactions (panning, zooming), collected by Google to improve its services (difference 11);
  - Google or Apple: only shortened Maps links the user shares or pastes are opened (FR-23);
  - Google Forms: only when the user sends feedback, the message, its type, the app version, the OS name and version (C-1: disclosed), and the date and time;
  - GitHub Pages: the IP address and normal request data, when the user opens the policy page;
  - the OS share sheet: only to the app the user picks.
- **FR-4** The "on your device" section lists the last 3 trips (place names, coordinates, stops, avoid options; no times), the language choice, whether the guide was seen, and the widget's last trip (title, time, weather). It says that the app does not send this stored data to us or to any service, and that the phone's own backup may include it: on Android, the backup in the user's Google account (trips, settings and widget); on iPhone, possibly the widget's last trip and shared text that is still waiting, but not the trips or settings. The user controls these backups in the phone's settings. It must not say that the data "never leaves the device". The text also makes clear that planning a trip sends its places to the services in FR-3. It also names:
  - on iPhone, text shared to the app, kept until the app reads it;
  - temporary data that the map components (Apple Maps, Google Maps) may keep, which the app cannot control or clear;
  - in the web version, the trip in the page address and browser history.

  It must not say that nothing else is stored. It describes the app after FR-21, so it does not list cached service responses.
- **FR-5** The policy explains deletion: "Clear history" in the app deletes the recent trips and the widget's trip (FR-15); uninstalling the app deletes what it stored on the phone. It adds that a phone backup is separate: on Android, reinstalling the app may restore the data from the last backup, and a cleared trip can remain in that backup until the next backup replaces it; the user can delete backups in the phone's or Google account's settings. On iPhone, an older backup may still contain the widget's last trip. "Clear history" does not remove data kept by the map components or the browser history. It says that feedback already sent cannot be deleted from the app and how to ask for deletion (contact, FR-6).
- **FR-6** Contact shows the placeholder `CONTACT_EMAIL_TBD` and points to the in-app feedback form (task.md decision 2).
- **FR-7** Publisher shows the placeholder `PUBLISHER_TBD` (decision 3).
- **FR-8** The page shows an effective date and a "last updated" date. It says that changes are published on this page with a new date and that significant changes are also mentioned in the app's release notes.
- **FR-9 (proposed default)** The Turkish and English pages link to each other (language switch at the top).

In-app link
- **FR-10** The home screen (and the result screen, if the design keeps it in the shared header) offers a "Privacy policy" link that can be reached in at most 2 taps from the home screen, on iOS, Android and web. **Proposed default:** a text link at the bottom of the home screen's scroll content, plus an entry in the help (?) guide or header. The architect picks the final placement within this limit.
- **FR-11** The link opens the policy in the user's current app language: tr opens the Turkish page; en and es open the English page. The label is translated in all 3 languages. In Spanish the label (or an accessibility hint) makes clear that the page is in English.
- **FR-12** If the page cannot be opened (offline, no browser), the user sees a short localized message and the app does not crash.

Clear history
- **FR-13** A "Clear history" control is shown next to the recent trips on the home screen when at least one recent trip exists, and also when there are no recent trips but the widget holds one (for example after a `havatakip://result?trip=…` link). Stage 3 decides where it sits in that case and how the app knows what the widget holds. **Proposed default:** a small text button in the "recent" heading row. On activation, it removes AsyncStorage `recent-trips` and empties the recent list on screen immediately, without a restart.
  **Clear wins over the first load:** if clear is issued while the first read of `recent-trips` is still running, the late result is discarded, the list stays empty and storage stays cleared. This is a requirement on the hook. In the UI the case is narrow, because the control is hidden until the list has a trip; it is reachable only if a trip is remembered before the load ends.
  **Clear holds on every screen:** if more than one Plan screen is open, all show the same list, and planning a trip on another one never brings cleared trips back.
  **Widget unknown:** the app notes that the widget holds a trip before it fills the widget. If there is no note at start (for example on an iPhone restored from a backup), the app empties the widget once. After an update from a version without the note, this also removes a current trip from the widget, once.
- **FR-14 (confirmation, proposed default)** Clearing asks for confirmation first, with "Clear" (destructive) and "Cancel"; Cancel changes nothing. The confirmation must really work on web. Note that React Native's `Alert` with buttons does nothing on react-native-web, so the web path needs its own confirm (for example an in-app modal, which also suits iOS and Android). A new modal needs `key={scale}` on Android and `onShow={useModalStatusBar()}` (D-012); without the second, the status bar icons are white on white on Android 12–14 in the light theme. If it has a pressable backdrop, that is a sibling behind the content, never its parent (`docs/knowledge/architecture.md`). After clearing, the recent section disappears; no extra toast is required.
- **FR-15 Widget.** Clearing history also sets the home-screen widget to its empty state (`EMPTY_WIDGET`) on iOS and Android, and does nothing on web. Reason: the widget shows the last trip's place names and time; on Android it shows them indefinitely (difference 2), so leaving it would keep "history" visible after the user asked to clear it. The next trip the user plans fills the widget again as today.
- **FR-16 Kept.** Clearing history keeps `language` and `tutorial-seen` (these are settings, not history) and does not affect the planned trip on screen or the in-memory route cache.

Store privacy answers and follow-ups
- **FR-17** The release notes (`release.md`, stage 8) include a draft App Privacy answer sheet for App Store Connect, marked **"to be confirmed against Apple's current rules at stage 3"**:
  - Tracking: No. This answer and "not linked" below hold only if the cookie fix (FR-21) has shipped, because Google can use `NID` for ads.
  - Search History (the place searches the user types): App Functionality, not linked, not used for tracking.
  - Location (precise or coarse, as route coordinates or typed places are sent to services): App Functionality, not linked to identity, not used for tracking. This is a cautious declaration, because the app never reads the device location.
  - User Content, "Other User Content" or "Customer Support" (feedback message): App Functionality, not linked, not used for tracking.
  - It also covers the OS version in feedback (C-1; possibly "Other Diagnostic Data", a judgement for stage 3), the app name and version sent with service requests (difference 12; stage 3 confirms whether Apple counts it as a data type) and the policy URL.
  The analyst does not decide the final classification (decision 5). The Google Play counterpart is FR-20.
- **FR-18** The release checklist contains two **release blockers**: replace `CONTACT_EMAIL_TBD`, and replace `PUBLISHER_TBD`, before submission to **either store**, App Store or Google Play (decisions 2, 3). It also contains "enable GitHub Pages", "enter the policy URL and App Privacy answers in App Store Connect", "enter the policy URL and Data safety answers in Google Play Console", "feedback form configured in the release build", and:
  - an admin has set the Pages source to "GitHub Actions" and limited the `github-pages` environment to `main`;
  - a named person has read the privacy policy of each service, and the services text (FR-22) still fits;
  - KVKK and GDPR sections are decided after legal advice;
  - the separate task for the privacy manifests of the widget and share extensions is done (before the first upload to Apple, TestFlight included);
  - PR #11 and FR-21 are in the release build, and AC-25 to AC-27 passed on it or on a build of the same commit;
  - the Google Form does not collect email addresses or require sign-in;
  - someone is named to delete old feedback (FR-22);
  - testers with an older build have uninstalled and reinstalled it. On Android they clear the app's storage first, because a backup may restore cookies.
- **FR-19** It is recorded as a known follow-up (known-issues or a decision, at stage 8) that if voice input (PR #5) or any new data flow returns, the policy pages, the App Privacy answers and the Data safety answers must be updated in the same change (decision 6).
- **FR-20 Google Play Data safety.** The release notes (`release.md`) include, beside FR-17, a draft Data safety answer sheet, marked **"to be confirmed against Google's current rules at stage 3"**. [Google requires](https://support.google.com/googleplay/android-developer/answer/10787469) the form and a policy link for every app on closed, open or production tracks, even if it collects nothing; only apps exclusively on internal testing are exempt. The draft:
  - uses Google's definition: "collected" means sent off the device, including by SDKs and to third-party servers, so the answers can differ from FR-17;
  - covers the app's own requests on Android: search text (Google's "in-app search history"), route coordinates and place text, the feedback message with OS version, and the app name and version sent with each request (difference 12; stage 3 confirms whether Google counts it as a data type);
  - covers what the Google Maps SDK collects (difference 11): device details, crash and diagnostic data, SDK identifier, map interactions. The identifier must be declared, so "no identifiers" is not a valid answer;
  - answers, for each type: collected or shared, processed ephemerally or not, required or optional, purpose. Route data is **not** ephemeral, because Open-Meteo keeps logs for up to 90 days; and for the app: encrypted in transit, and whether users can request deletion;
  - lists the policy URL.
  The analyst does not decide the final classification.
  Stage 3 confirms the exact category names for both stores on the official pages.

Requests and remaining policy content (added 2026-12-27)
- **FR-21 No cookies and no HTTP cache for the app's own requests (proposed, G1-a).** Every request sent through `request()` in `src/lib/http.ts`:
  - sends `credentials: 'omit'` on iOS, Android and web, so no cookie is sent or stored;
  - on iOS and Android, carries the request header `Cache-Control: no-store`, so the response is not written to the HTTP cache. Expo ignores the fetch option `cache: 'no-store'` on phones, so the header is needed;
  - on web, uses the option `cache: 'no-store'` and **not** the header, because OSRM and Open-Meteo reject the header in the browser's CORS check.

  Method, body, `User-Agent` and the caller's own headers do not change. The in-memory route cache stays. The only cost is one more request when the same place search is repeated within an hour. It needs no new dependency and no native code, and is implemented after PR #11 merges, because both change the same function.
  **Evidence:** on iOS, a test program in the simulator (iOS 27.2) confirmed both settings, including redirects. On Android, both come from reading the Expo and OkHttp source; no device check has been done.
- **FR-22 Retention, security and third parties.** The policy says:
  - how long feedback is kept and who can read it (G1-b);
  - that the app's own requests use HTTPS;
  - that each service is responsible for the data it receives and handles it under its own privacy policy, with links; and that feedback is different, because we receive it and Google stores it for us;
  - that Photon (komoot), Open-Meteo, OSRM (FOSSGIS e.V.) and OpenStreetMap are free public services, used under their published terms without a separate data protection agreement;
  - that Google Maps features are subject to Google's additional terms and privacy policy.

  It must not promise how the services protect data, and must not say that we have no contract with any of them: Google's Maps terms contain data protection terms. The exact text is in design.md section 1 (P4).
- **FR-23 Short links (P7).** The app opens a `goo.gl` address only when its path starts with `/maps/`. Any other `goo.gl` link is treated as "no Maps link" and is not requested. `maps.app.goo.gl` and `maps.apple` work as before.
- **FR-24 Search note (P6).** The Plan screen shows one short line near the place fields saying that place searches are sent to Photon while the user types.

## Non-functional requirements
- **NFR-1 Placeholders impossible to miss.** On the published page, each placeholder appears literally (`CONTACT_EMAIL_TBD`, `PUBLISHER_TBD`), visually highlighted, and is not hidden in a comment. They also appear in the release checklist as blockers for both stores (FR-18).
- **NFR-2 Plain static page.** Hand-written HTML (with inline or one local CSS file), no build step, no framework, no JavaScript required to read it, and no third-party fonts, scripts, analytics or embeds. The page itself sends no data anywhere beyond the GitHub Pages request.
- **NFR-3 Accessible and readable.** `<html lang="tr">` or `lang="en"`; a single `h1` and logical `h2` sections; a viewport meta tag; readable on a 320 px wide phone without horizontal scrolling; sufficient contrast; the `<title>` names the app and "privacy policy".
- **NFR-4 No new data leaves the device** because of this feature. Opening the policy is a request to GitHub Pages only when the user taps the link. Clearing history is local. The header in FR-21 holds no data about the user.
- **NFR-5 No new dependency.** Use the installed `expo-web-browser` or React Native `Linking`; justify anything else. No `app.json` change to permissions or `allowBackup`.
- **NFR-6 Languages.** Every new user-visible string and accessibility label exists in tr, en and es (the `Strings` type enforces the keys).
- **NFR-7 Accessibility in the app.** The link has role `link` (or button) and a localized label; the clear control has a localized label stating what it deletes; the confirmation dialog is announced and reachable by VoiceOver and TalkBack; touch targets are at least 44 pt / 48 dp.
- **NFR-8 Platforms.** It works on iOS and Android, web keeps building and working, and widget calls stay behind the existing Expo Go and web guards (`update.ts`, `update.web.ts`).
- **NFR-9 Accuracy over time.** The policy describes only what the app does at the commit it ships with, including its bundled SDKs and the OS backup defaults. The cookie and cache statements are true only with FR-21, so the policy is not published for a build without it. Reviewers at stage 7 check the policy against the inventory.

## Acceptance criteria
Verification "review" means the reviewer or manager checks a document against the code or checklist at G6–G8 (no device needed).

| ID | Given / When / Then | Verify | Covers |
| --- | --- | --- | --- |
| AC-1 | Given the repository, when the Turkish and English policy files are read, then each has `<html lang>` set to `tr` / `en`, exactly one `h1`, a viewport meta tag and no `<script>` element | auto | FR-1, NFR-2, NFR-3 |
| AC-2 | Given both policy files, when their text is checked, then each contains `CONTACT_EMAIL_TBD` and `PUBLISHER_TBD` in visible text (not in an HTML comment), plus an effective date | auto | FR-6, FR-7, FR-8, NFR-1 |
| AC-3 | Given both policy files, when their text is checked, then each names Photon, Apple, Google Routes, OSRM, Open-Meteo, OpenStreetMap, Google Maps and Google Forms | auto | FR-3 |
| AC-4 | Given the policy pages, when compared with the inventory in this document, then every statement in FR-2 (a)–(k), FR-3, FR-4 and FR-5 is present in both languages, says the same thing, and contains nothing the app does not do. Neither page says that stored data "never leaves the device", or that uninstalling deletes everything without mentioning backups, or that nothing else is stored. "No cookies" is said only of the app's own requests | review | FR-2–FR-5, NFR-9 |
| AC-5 | Given the language → policy URL mapping, when asked for tr, it returns the Turkish URL; for en and es it returns the English URL; both are `https://` URLs on the repository's GitHub Pages host | auto | FR-1, FR-11 |
| AC-6 | Given all 3 languages, when typecheck and the locale tests run, then every new key (link label, clear label, confirm title, text and buttons, open-failed message, search note, accessibility labels) exists and is non-empty in each | auto | NFR-6 |
| AC-7 | Given 2 stored recent trips plus `language` and `tutorial-seen`, when history is cleared, then `recent-trips` is gone (or reads as an empty list), the hook returns `[]`, and `language` and `tutorial-seen` are unchanged. Given the first `getItem` is delayed, when clear is called before it resolves with 2 trips, then after it resolves the hook still returns `[]` and `recent-trips` is still cleared. Given two instances of the hook with 2 stored trips, when one clears and the other then remembers a new trip, then both return only the new trip and only it is stored. (The HTTP cache and cookies are checked in AC-27) | auto (hook test, `tests/render-hook.ts`) | FR-13, FR-16 |
| AC-8 | Given the recent list is shown, when the user taps "Clear history" and then Cancel, then the list and storage are unchanged; when they confirm instead, the recent section disappears at once and is still gone after restarting the app | manual-ios, manual-android, manual-web | FR-13, FR-14 |
| AC-9 | Given no recent trips and no trip on the widget, when the home screen opens, then no clear control is shown. Given no recent trips but a trip on the widget, then the control is shown, and confirming it empties the widget | manual-ios, manual-android | FR-13 |
| AC-10 | Given a planned trip shown on the home-screen widget, when history is cleared, then the widget shows its empty state ("Plan a trip"); planning a new trip fills it again | manual-ios, manual-android | FR-15 |
| AC-11 | Given the app in Turkish, when the user opens the privacy link from the home screen (at most 2 taps), then the Turkish page opens; given English or Spanish, the English page opens; then the user returns to the app in the same state | manual-ios, manual-android, manual-web | FR-10, FR-11 |
| AC-12 | Given airplane mode, when the user taps the privacy link, then the app shows a localized message or the browser's offline page and the app does not crash | manual-ios, manual-android | FR-12 |
| AC-13 | Given VoiceOver (iOS) or TalkBack (Android), when the user moves to the privacy link, the clear control and the confirmation, then each is announced with its localized label and role and can be activated | manual-ios, manual-android | NFR-7 |
| AC-14 | Given the published pages, when opened on a phone browser at 320 px width with JavaScript disabled, then the text is readable without horizontal scrolling, and the TR↔EN links work | manual-web | NFR-2, NFR-3, FR-9 |
| AC-15 | Given the change, when the diff is reviewed, then there is no new dependency, no `app.json` change to permissions or `allowBackup` and no new network call except opening the policy URL on tap. Existing requests change only by the settings in FR-21 and the link rule in FR-23 | review | NFR-4, NFR-5, FR-21 |
| AC-16 | Given `release.md` and the task checklist, then they contain the two placeholder release blockers, both worded as blocking submission to the App Store and Google Play; the Pages, App Store Connect, Google Play Console (policy URL, Data safety answers) and feedback-form steps; the other checklist lines in FR-18; and the App Privacy and Data safety drafts, each marked "to be confirmed" or confirmed at stage 3 with its source. The Data safety draft covers the data collected by the Google Maps SDK, including its identifier. Both drafts cover search history, and the Data safety draft does not call route data ephemeral | review | FR-17, FR-18, FR-20 |
| AC-17 | Given `docs/knowledge/` after stage 8, then the voice-input follow-up (decision 6) is recorded and names the policy, App Privacy and Data safety | review | FR-19 |
| AC-18 | Given the whole change, when `npm test`, lint and typecheck run, then all pass, including every test on `main` at that time. The only existing expectation that may change is the exact-header test in `tests/http.test.ts` (see Impact) | auto | NFR-8 |
| AC-19 | Given both policy files, when the text of the "on your device" and deletion sections is checked, then each section mentions phone backups ("yedek" / "backup") in both languages, and the deletion section says that reinstalling on Android may restore data | auto (wording judged in AC-4) | FR-4, FR-5 |
| AC-20 | Given both policy files, when compared with difference 11, then the "no analytics or crash reporting" statement is limited to the app itself, and the Google Maps (Android) entry lists device details, crash data, IP address, SDK identifier and map interactions | review | FR-2, FR-3 |
| AC-21 | Given both policy files, when compared with difference 12 and `src/lib/http.ts` at the commit the policy ships with, then both say that the app name and version go with the app's own requests on iPhone and Android, name the services that receive them, and do not present the app version as sent only with feedback. The cookie and cache statements match `http.ts` at the same commit | review | FR-3, FR-21, NFR-9 |
| AC-22 | Given the iOS/Android setup, when each service is called (Photon, Google Routes, OSRM, Open-Meteo, short Maps link, Google Forms), then the request has `credentials: 'omit'` and the header `Cache-Control: no-store`, and its method, body, `User-Agent` and caller headers are unchanged | auto | FR-21 |
| AC-23 | Given the web setup, when a request is sent, then it has `credentials: 'omit'` and `cache: 'no-store'`, and the app adds no `Cache-Control` or `User-Agent` header | auto | FR-21 |
| AC-24 | Given the code in `src/`, when it is searched for network calls, then there is none outside `http.ts` except the Apple MapKit module, the map displays and opening the policy page. (`trip.ts` and `route-estimate.ts` have a parameter named `fetch`; it is not a network call) | auto | FR-21, NFR-9 |
| AC-25 | Given a fresh install, when the tester searches, plans a trip, opens a Google and an Apple short link and sends feedback, then the HTTP cache holds no response from these services and the cookie store holds no cookie from them. The same steps on a build without FR-21 do show them, which proves the check works | manual-ios, manual-android | FR-21 |
| AC-26 | Given FR-21, when the tester opens a Google and an Apple short link, then the stops are the same as before the change, also once from an EU connection, where Google may show a consent page; and when feedback is sent, its row arrives in the form | manual-ios, manual-android | FR-21 |
| AC-27 | Given a planned trip on a fresh install, when history is cleared, then the search text and coordinates are not in `recent-trips`, the widget data, the HTTP cache or the cookies. Not covered: OS snapshots, backups, map component data and freed SQLite pages | manual-ios, manual-android | FR-13, FR-15, FR-21 |
| AC-28 | Given the web version, when the tester searches, plans a route and loads the weather, then all three work and the console shows no CORS error | manual-web | FR-21, NFR-8 |
| AC-29 | Given both policy files, then each states the feedback retention period and who can read feedback as decided in G1-b, that the app's own requests use HTTPS, and the services text of FR-22 with its links. Neither page promises how the services protect data or says that we have no contract with any service. Both explain the exact coordinates (FR-2) and name FOSSGIS e.V. (FR-3) | review | FR-2, FR-3, FR-22 |
| AC-30 | Given the widget note, when a trip goes to the widget, then the note is saved before the widget is written. Given no note at start, then the widget is emptied once, and not again at the next start. Given a clear while a widget write is waiting, then the widget ends empty | auto (hook test) | FR-13, FR-15 |
| AC-31 | Given a shared `https://goo.gl/abc` link, when it is read, then no request is sent and the user gets the "no Maps link" error; given `https://goo.gl/maps/abc`, then it is opened as before | auto | FR-3, FR-23 |
| AC-32 | Given the Pages workflow, then its job runs only on `main`, every action has a full commit SHA, and only the policy folder is uploaded. The `github-pages` environment allows only `main` (checked by an admin before the merge) | review | FR-1 |
| AC-33 | Given the Plan screen in each of the 3 languages, then the line about the place search is visible near the fields and is read by VoiceOver and TalkBack | manual-ios, manual-android | FR-24 |
| AC-34 | Given stored recent trips whose read fails, when the Plan screen opens, then the hook reports that trips may be stored and "Clear history" is shown. Given a later successful read, a new trip or a successful clear, then the report ends. A clear that fails keeps it while the stored list is still unread | auto (hook test); the button itself by review | FR-13 |
| AC-35 | Given both policy files, when the deletion section is read, then it says that Open-Meteo deletes its logs after 90 days, that we do not know how long the other services keep what they receive, how to ask a service for deletion, and how to stop sending data. Feedback stays separate: we delete it after 12 months | auto (wording by review) | FR-5, FR-22 |

Where to look for AC-25 and AC-27:
- **iOS** (app data container): `Library/Caches/com.havatakip.app/Cache.db` (and its `-wal` file) and `Library/Cookies`.
- **Android** (debuggable build, with `run-as`): `cache/http-cache`. Cookies are in the WebView cookie store; its exact path is unverified, so QA must find it first.

## Impact
| Area | Files / items | Change expected |
| --- | --- | --- |
| Policy pages | new static HTML (TR, EN) in a folder served by GitHub Pages; location chosen at stage 3 (see Risks) | new |
| Home screen | `src/app/index.tsx` (recent heading row, footer link) | clear control, link |
| Header / guide | `src/components/app-header.tsx` or `tutorial.tsx` (if the link goes there) | possible link |
| Hooks | `src/hooks/use-recent-trips.ts` | one shared list for all screens; add clear; discard a late first load after a clear. New `use-widget-trip.ts` |
| Lib | new or existing `src/lib` module for the policy URL mapping | new pure function |
| Requests | `src/lib/http.ts` (after PR #11) | the two settings in FR-21; `src/lib/maps-link.ts`: FR-23 |
| Widget | `src/widgets/update.ts`, `update.web.ts` (reset to `EMPTY_WIDGET`) | small addition |
| Strings | `src/lib/strings.ts` (tr, en), `src/lib/locales/es.ts` | new keys |
| Storage keys | `recent-trips` removed on clear; new `widget-trip` (no trip data); `language`, `tutorial-seen` unchanged | behavior |
| Share text | none | none |
| Config | `app.json`, `app.config.js`: none expected (`allowBackup` stays at its default); iOS privacy manifest check at stage 3 (task.md risk) | maybe |
| Tests | new: policy files (AC-1–3, AC-19), URL mapping (AC-5), locales (AC-6), clear hook including the delayed load (AC-7); existing `features.test.ts` locale checks. `tests/http.test.ts`: new AC-22 and AC-23 checks; the test "her servise giden istek uygulamanin kimligini tasir…" compares exact headers, so its expectation changes and its helper must also return `credentials`. New source check (AC-24) | new tests, one changed |
| Release | `release.md`: App Privacy and Data safety drafts, steps for both stores | new at stage 8 |
| README | "Son aramalar" (clearing), "Geri bildirim" (OS version, C-1), new "Gizlilik" section with the URL and the app version sent with requests (difference 12) | update at stage 8 |
| Knowledge | `architecture.md` (storage, backups, policy URL), `known-issues.md` (voice follow-up, form setting dependency, map SDK data, data left by older builds), `decisions.md` (decisions 1, 5, and 9, 10 and G1-a if confirmed) | update at stage 8 |

## Conflicts with existing decisions or docs
- **C-1 (resolved 2026-12-23, balmonderb: option (a), disclose; no code change): feedback payload vs. PRD and README.** The PRD (Non-functional, Privacy) and README "Geri bildirim" say feedback sends "message, type, app version, date". The code also sends OS name and version (`feedback-button.tsx:42`). Options:
  - (a) keep the code; the policy and App Privacy answers disclose "OS name and version"; README updated now, PRD later (KI-1). **Recommended:** no code change, and it helps with bug reports.
  - (b) remove OS info from the payload to match the PRD; the policy lists only the four fields. This is a small code change and a loss of debugging information.
- **PRD "Searches … stay on the device" (non-blocking, noted).** The app sends stored *recent* searches nowhere, but the phone's OS backup may include them (difference 10), and typed search text is sent to Photon. The policy follows the code. The PRD is out of date (KI-1).
- PRD/UX spec language lists (7 languages): superseded by D-005, which the language task replaces with Turkish, English and Spanish; the link label goes into these 3.
- No conflict with D-001 (no backend: the pages are static on GitHub Pages), D-002, D-004 (iOS, Android and web are covered; since this revision, both stores too) or AGENTS.md (logic in `src/lib`, no new dependency).

## Recommended track
L: it is the app's public data statement and compliance for both stores (privacy), with a new user-facing control and widget behavior. Stakeholder approval at G1 and G2 is required (workflow §2).

## Assumptions
- One policy (not separate iOS, Android and web policies), with platform differences stated inline (for example "on iPhone, Apple Maps; on Android, Google Maps").
- The effective date is the date the page is first published. Stage 8 sets it, and the docs agent updates it if text changes before merge.
- A Google Routes key may be present in a release build, so the policy describes Google Routes as "if used".
- A Google Maps Android key will be set for the Android release, so the policy covers Google Maps on Android and what its SDK collects.
- PR #11 is merged, so FR-21 can be implemented. If the header changes, FR-3 and AC-21 follow the code that ships (NFR-9).
- No one outside the team has a build (G1-c; balmonderb, 2026-12-27).
- The Android release goes to a Google Play track that requires the Data safety form (closed, open or production), not only internal testing.
- Android backups stay on (Expo's default); the policy describes them instead of the app turning them off.
- Clearing history does not need an undo.
- Criteria marked "review" are document checks by the reviewer or manager, since no device or test applies.

## Risks and open questions
- **C-1 resolved:** disclose the OS name and version sent with feedback (balmonderb, 2026-12-23).
- **answered (balmonderb 2026-12-27, Baran 2026-12-28):** G1-a to G1-e, all as recommended. See "Decided at G1".
- **answered (balmonderb, 2026-12-27): a trip that is only on the widget.** A `havatakip://result?trip=…` link fills the widget but adds no recent trip. The clear control is therefore also shown when the widget holds a trip (FR-13, AC-9).
- **non-blocking: Android is unverified.** The cookie and cache behavior on Android, before and after FR-21, comes from source code only. AC-25 is the first real check.
- **non-blocking:** Should the clear control and the privacy link sit where FR-10, FR-13 and FR-14 propose (text button in the "recent" heading with an in-app confirm modal; footer link on the home screen)? These are proposed defaults; stakeholders can change them at G1 without affecting the rest.
- **non-blocking (stage 3):** where the pages live. Publishing GitHub Pages from `/docs` would also publish `docs/sdlc/` and `docs/knowledge/` as web pages. The repository is public, so nothing secret is exposed, but it is untidy. A dedicated folder or a Pages workflow avoids this.
- **non-blocking (stage 3):** Apple's definition of "collected" data (real-time requests not retained by the developer) may change whether location is declared at all. Google Maps on Android is outside Apple's form but belongs in the policy and in Google's Data safety form (FR-20). The iOS privacy manifest for AsyncStorage `UserDefaults` is already a risk in task.md.
- **non-blocking (stage 3):** Google's page is not consistent about ephemeral processing: the main text says such data must be included in the form response, but one FAQ answer says it need not be. The draft follows the main text (the stricter reading). We also do not control whether Photon, OSRM, Open-Meteo or Google keep requests, so "ephemeral" needs evidence for each service; for Open-Meteo the evidence is against it (FR-20).
- **non-blocking: turn Android backups off instead?** Considered: `allowBackup: false` in `app.json`. Not proposed: it needs stakeholder approval, users would lose their trips and settings when they reinstall or change phones, and on some Android 12+ devices direct device-to-device transfer still copies the data, so the policy would still need a caveat. Accurate wording (Baran's first option) is enough. Stakeholders can choose otherwise at G1; FR-4, FR-5, NFR-5, AC-15 and AC-19 would then change.
- **non-blocking (for the architect):** `remember()` has the same race today. If it runs before the first load ends, it writes only the new trip to storage (older trips are lost), and the late load then replaces the on-screen list with the old one. This exists before this task and is out of scope, unless the FR-13 guard fixes it at no extra cost.
- **non-blocking:** "Feedback not linked to identity" depends on the Google Form keeping email collection and sign-in off (README step 3). A form owner could change that without any code change. FR-18 has a checklist line for it.
- **non-blocking:** GitHub Pages is not enabled yet (task.md). AC-11 and AC-14 cannot pass until a stakeholder enables it.
- **Linking each service's privacy policy** is now required (FR-22).
- **open (design.md):** Baran checks the corrected services text (P4). P6 and P7 are answered: yes.

## Knowledge updates proposed
- `architecture.md`: the policy URL and where it is defined; `recent-trips` can now be cleared; clearing resets the widget; which stored data OS backups include on Android and iOS (difference 10).
- `known-issues.md`: (1) the policy, App Privacy and Data safety answers must change with any new data flow or SDK, for example voice input from PR #5 (decision 6); (2) the policy statement depends on the Google Form settings; (3) PRD and README understate the feedback payload (until the docs are updated, C-1); (4) Google's map SDK collects diagnostics on Android, so check its disclosure page when `react-native-maps` is upgraded; (5) the `remember()` race, if it is not fixed in this task; (6) cookies and cached responses from builds before FR-21 stay on the phone until reinstall.
- `decisions.md` (stage 8): decisions 1 and 5 from task.md, "clear history also resets the widget", and, if confirmed at G1, decisions 9 (Android backups stay on and are disclosed) and 10 (Data safety in scope), and "the app's own requests use no cookies and no HTTP cache" (FR-21).

## Handoff notes
- G1 is approved by both stakeholders (balmonderb 2026-12-27, Baran 2026-12-28). C-1 is answered.
- Counts are now 24 FR, 9 NFR and 33 AC.
- For the architect: decide the Pages layout and URL (repository `Balmonderb/HavaTakip`, so `https://balmonderb.github.io/HavaTakip/...`), `expo-web-browser` vs `Linking`, a cross-platform confirm (not `Alert` alone, FR-14), and how the widget is reset (`updateTimeline`/`updateSnapshot` with `EMPTY_WIDGET`). Confirm the App Privacy draft and the privacy manifest against Apple's current documentation, and the Data safety draft against Google's. Design the clear so that it wins over a running first load (FR-13). Keep `src/lib/http.ts` free of React Native imports when separating phone and web (FR-21). Smaller points to check:
  - the Android map toolbar (`toolbarEnabled`) can offer to open Google Maps;
  - the `Accept-Language` header may go with requests;
  - the iOS privacy manifest may need reason 1C8F.1 for the App Group `UserDefaults`;
  - unused Android permissions (`SYSTEM_ALERT_WINDOW`, `VIBRATE`, storage) are a separate decision.
- For QA: AC-1 to AC-3 and AC-19 can read the HTML files with `node:fs` in a `node:test`; AC-19 needs stable section ids in the HTML. AC-7 can use the hook test setup with a `getItem` that the test resolves by hand. AC-22 can extend the existing test in `tests/http.test.ts`. AC-22 must check the header, not the `cache` option, which phones ignore.
