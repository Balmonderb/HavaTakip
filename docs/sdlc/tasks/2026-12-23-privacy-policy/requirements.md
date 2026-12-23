# Requirements — 2026-12-23-privacy-policy
- Agent: requirements-analyst · Stage: 2 Requirements · Status: complete
- Inputs read: task.md, AGENTS.md, README.md, docs/knowledge/decisions.md, known-issues.md, testing.md, architecture.md, docs/sdlc/workflow.md, docs/HavaTakip-PRD.docx, docs/HavaTakip-UX-Flow-Spec.docx, src/lib/{places,routing,weather,maps-link,feedback,widget-data,shared-inbox,history,http,trip-text,strings}.ts, src/lib/locales/*.ts, src/hooks/{use-recent-trips.ts,use-language.tsx,use-tutorial.ts}, src/app/{index,result}.tsx, src/components/{app-header,feedback-button,route-map,route-map.web}.tsx, src/widgets/update*.ts, modules/apple-routing/ios/AppleRoutingModule.swift, app.json, app.config.js, package.json
- Date: 2026-12-23

## Outcome
People who install HavaTakip (and Apple's App Review) need to know, in plain words, what the app does with their data before and after they use it. A public privacy policy in Turkish and English that matches the code, a link to it inside the app, and a way to delete the stored trip history give users that knowledge and control. They also meet Apple's requirement for a privacy policy URL and accurate App Privacy answers before submission.

## Current behavior
- **No policy and no in-app link.** Nothing in `src/` opens a web page: there is no `expo-web-browser` or `Linking` import, though `expo-web-browser` ~58.1.0 is installed (`package.json:22`). There is no settings screen. The home screen has the form, the recent list (`src/app/index.tsx:212-235`), the Maps link box, and two floating buttons (suggest, feedback: `index.tsx:255-264`). The header has help (?) and the language menu (`src/components/app-header.tsx`).
- **History.** `useRecentTrips` (`src/hooks/use-recent-trips.ts`) keeps the last 3 trips under AsyncStorage `recent-trips`: origin and destination with name and coordinates, via stops (coordinates and optional query text), and avoid options. Times are not stored (`src/lib/history.ts:6`). The hook only reads and writes. It has no clear function, so today the only way to delete history is to uninstall the app (or clear site data on web).
- **Settings in storage.** `language` (`use-language.tsx:7`) and `tutorial-seen` (`use-tutorial.ts:4`).
- **Widget.** After each result, `result.tsx:65` sends `widgetTimeline(points, tripTitle(request), t)`. The title is "origin → destination" place names (`trip-text.ts:6`), plus the departure day and time and up to 5 weather rows. iOS stores a timeline that switches to `EMPTY_WIDGET` 1 hour after arrival (`widget-data.ts:75`). Android stores only a snapshot (`src/widgets/update.ts:15`), so the last trip's place names **stay on the home screen indefinitely** until another result opens (README "Widget" confirms). There is no widget on web (`update.web.ts`).
- **Network.** All `src/lib` requests go through `request()` (`http.ts:14`). There are no accounts, analytics, crash reporting, ads, location permission or location API, and no microphone or speech. I verified this by grepping `src/`, `modules/`, `app.json` and `package.json`.

### Verification of the manager's data inventory (task.md)
The inventory is correct, with these differences and additions:
1. **Feedback sends more than "app version".** The `version` field is `` `${appVersion} (${Platform.OS} ${Platform.Version})` `` (`src/components/feedback-button.tsx:42`). Google Forms therefore also receives the **OS name and OS version**. The PRD ("Feedback sends only the message, its type, the app version and the date") and README "Geri bildirim" also leave this out. See Conflict C-1.
2. **Android widget does not clear itself.** The inventory says "widget snapshot of the current trip". On Android it is really the *last* trip and stays visible with place names and time. On iOS it empties 1 h after arrival. This affects FR-15.
3. **Apple receives address text too.** It gets more than coordinates: when a stop came from a link with only a name, `MKLocalSearch.naturalLanguageQuery` sends that text to Apple (`AppleRoutingModule.swift:79-80`). The inventory says this; I confirmed it. Google Routes likewise receives `address: query` (`routing.ts:71`) and the API key in a header (`routing.ts:79`).
4. **Shared links.** Only links whose host is in `SHORT_HOSTS` (`maps.app.goo.gl`, `goo.gl`, `maps.apple`, `maps-link.ts:17`) are fetched. Full links are parsed on the device with no request. The fetch follows redirects and reads the page (`maps-link.ts:200-210`), so Google or Apple sees a normal web request from the device.
5. **Share sheet (not in the inventory).** "Share" sends a text summary with place names and times through the OS share sheet (`result.tsx:100-102`). It leaves the device only to the app the user picks, by the user's action. The policy should say so.
6. **Web storage.** On web, AsyncStorage keeps the same keys in the browser's local storage. Web is not a release target (D-004), but the policy text "stored on your device" stays true.
7. **In-memory only.** This covers shared text (`shared-inbox.ts`), the route cache (`routing.ts:226-240`) and the trip parameters passed to the result screen. Nothing is written to storage, and all of it is gone when the app is closed.
8. **Feedback form settings matter.** "Not linked to identity" holds only while the Google Form keeps "collect email addresses" off and does not require sign-in (README "Geri bildirim" step 3). The app cannot enforce this; see Risks.
9. **Feedback may be off.** When `EXPO_PUBLIC_FEEDBACK_FORM_URL` is missing or invalid, the feedback button shows "not configured" and sends nothing (`feedback-button.tsx:36`). A release build must have the form configured, because the policy offers the form as a contact channel.

## Scope
In scope:
- Public privacy policy pages in Turkish and English, static, published with GitHub Pages from this repository.
- An in-app link to the policy, labeled in all 6 languages, on iOS, Android and web.
- A "clear history" control that deletes the recent trips (and resets the widget, FR-15).
- New strings in `src/lib/strings.ts` (tr, en) and `src/lib/locales/{es,fr,hi,zh}.ts`.
- The App Privacy answers as a release deliverable (draft, to be confirmed at stage 3).
- Release checklist blockers for the placeholders; README and knowledge updates (stage 8).

Out of scope:
- Policy pages in es, fr, hi, zh (later; those languages link to English).
- Changes to what the app sends (no service is added or removed, and the feedback payload is unchanged unless C-1 says otherwise).
- A settings screen, account, consent banner or analytics.
- Enabling GitHub Pages and entering answers in App Store Connect (stakeholder manual steps).
- Voice input (closed PR #5); see FR-19.

## Functional requirements
Policy content and publishing
- **FR-1** The repository contains a privacy policy page in Turkish and one in English, with the same content, published by GitHub Pages from this repository at stable public HTTPS URLs. The URLs are defined in one place in the app code.
- **FR-2** The policy matches the verified inventory above and states in plain words:
  - (a) no account or sign-in; no analytics, crash reporting, advertising or tracking, and no data sold or shared for advertising;
  - (b) the app does not ask for and does not use the device location, and places are typed in or come from a shared Maps link;
  - (c) the app does not use the microphone or speech;
  - (d) for each third-party service, what it receives and when (FR-3);
  - (e) what stays on the device (FR-4) and how to delete it (FR-5);
  - (f) contact (FR-6); (g) publisher (FR-7); (h) effective date (FR-8); (i) how changes are announced (FR-8).
- **FR-3** The third-party section names each receiver, its purpose, the data sent and when, and that each request also exposes the device's IP address and normal request data to that service:
  - Photon (komoot), place search: search text and language;
  - Apple MapKit (iOS), routing: stop coordinates or place text, departure time, avoid options;
  - Google Routes API (only if the build has a key): the same;
  - OSRM public server, fallback routing: stop coordinates;
  - Open-Meteo, weather: route points rounded to about 11 m, and the time window;
  - map display: Apple Maps (iOS), Google Maps (Android), OpenStreetMap tiles (web), which receive the visible map area;
  - Google or Apple: only shortened Maps links the user shares are opened;
  - Google Forms: only when the user sends feedback, the message, its type, the app version, the OS name and version (C-1: disclosed) and the date;
  - the OS share sheet: only to the app the user picks.
- **FR-4** The "on your device" section lists the last 3 trips (place names, coordinates, stops, avoid options; no times), the language choice, whether the guide was seen, and the widget's last trip (title, time, weather). It says these never leave the device and are not backed up by the app to any server.
- **FR-5** The policy explains deletion: "Clear history" in the app deletes the recent trips and the widget's trip (FR-15); uninstalling the app deletes everything it stored. It says that feedback already sent cannot be deleted from the app and how to ask for deletion (contact, FR-6).
- **FR-6** Contact shows the placeholder `CONTACT_EMAIL_TBD` and points to the in-app feedback form (task.md decision 2).
- **FR-7** Publisher shows the placeholder `PUBLISHER_TBD` (decision 3).
- **FR-8** The page shows an effective date and a "last updated" date. It says that changes are published on this page with a new date and that significant changes are also mentioned in the app's release notes.
- **FR-9 (proposed default)** The Turkish and English pages link to each other (language switch at the top).

In-app link
- **FR-10** The home screen (and the result screen, if the design keeps it in the shared header) offers a "Privacy policy" link that can be reached in at most 2 taps from the home screen, on iOS, Android and web. **Proposed default:** a text link at the bottom of the home screen's scroll content, plus an entry in the help (?) guide or header. The architect picks the final placement within this limit.
- **FR-11** The link opens the policy in the user's current app language: tr opens the Turkish page; en, es, fr, hi and zh open the English page. The label is translated in all 6 languages. In es, fr, hi and zh the label (or an accessibility hint) makes clear that the page is in English.
- **FR-12** If the page cannot be opened (offline, no browser), the user sees a short localized message and the app does not crash.

Clear history
- **FR-13** A "Clear history" control is shown next to the recent trips on the home screen when at least one recent trip exists. **Proposed default:** a small text button in the "recent" heading row. On activation, it removes AsyncStorage `recent-trips` and empties the recent list on screen immediately, without a restart.
- **FR-14 (confirmation, proposed default)** Clearing asks for confirmation first, with "Clear" (destructive) and "Cancel"; Cancel changes nothing. The confirmation must really work on web. Note that React Native's `Alert` with buttons does nothing on react-native-web, so the web path needs its own confirm (for example an in-app modal, which also suits iOS and Android). After clearing, the recent section disappears; no extra toast is required.
- **FR-15 Widget.** Clearing history also sets the home-screen widget to its empty state (`EMPTY_WIDGET`) on iOS and Android, and does nothing on web. Reason: the widget shows the last trip's place names and time; on Android it shows them indefinitely (difference 2), so leaving it would keep "history" visible after the user asked to clear it. The next trip the user plans fills the widget again as today.
- **FR-16 Kept.** Clearing history keeps `language` and `tutorial-seen` (these are settings, not history) and does not affect the planned trip on screen or the in-memory route cache.

App Privacy and follow-ups
- **FR-17** The release notes (`release.md`, stage 8) include a draft App Privacy answer sheet for App Store Connect, marked **"to be confirmed against Apple's current rules at stage 3"**:
  - Tracking: No.
  - Location (precise or coarse, as route coordinates or typed places are sent to services): App Functionality, not linked to identity, not used for tracking.
  - User Content, "Other User Content" or "Customer Support" (feedback message): App Functionality, not linked, not used for tracking.
  - It also covers the OS version in feedback (C-1) and the policy URL.
  The analyst does not decide the final classification (decision 5).
- **FR-18** The release checklist contains two **release blockers**: replace `CONTACT_EMAIL_TBD`, and replace `PUBLISHER_TBD`, before App Store submission (decisions 2, 3). It also contains "enable GitHub Pages", "enter the policy URL and App Privacy answers in App Store Connect" and "feedback form configured in the release build".
- **FR-19** It is recorded as a known follow-up (known-issues or a decision, at stage 8) that if voice input (PR #5) or any new data flow returns, the policy pages and the App Privacy answers must be updated in the same change (decision 6).

## Non-functional requirements
- **NFR-1 Placeholders impossible to miss.** On the published page, each placeholder appears literally (`CONTACT_EMAIL_TBD`, `PUBLISHER_TBD`), visually highlighted, and is not hidden in a comment. They also appear in the release checklist (FR-18).
- **NFR-2 Plain static page.** Hand-written HTML (with inline or one local CSS file), no build step, no framework, no JavaScript required to read it, and no third-party fonts, scripts, analytics or embeds. The page itself sends no data anywhere beyond the GitHub Pages request.
- **NFR-3 Accessible and readable.** `<html lang="tr">` or `lang="en"`; a single `h1` and logical `h2` sections; a viewport meta tag; readable on a 320 px wide phone without horizontal scrolling; sufficient contrast; the `<title>` names the app and "privacy policy".
- **NFR-4 No new data leaves the device** because of this feature. Opening the policy is a request to GitHub Pages only when the user taps the link. Clearing history is local.
- **NFR-5 No new dependency.** Use the installed `expo-web-browser` or React Native `Linking`; justify anything else. No `app.json` permission change.
- **NFR-6 Languages.** Every new user-visible string and accessibility label exists in tr, en, es, fr, hi, zh (the `Strings` type enforces the keys).
- **NFR-7 Accessibility in the app.** The link has role `link` (or button) and a localized label; the clear control has a localized label stating what it deletes; the confirmation dialog is announced and reachable by VoiceOver and TalkBack; touch targets are at least 44 pt / 48 dp.
- **NFR-8 Platforms.** It works on iOS and Android, web keeps building and working, and widget calls stay behind the existing Expo Go and web guards (`update.ts`, `update.web.ts`).
- **NFR-9 Accuracy over time.** The policy describes only what the code does at the commit it ships with. Reviewers at stage 7 check the policy against the inventory.

## Acceptance criteria
Verification "review" means the reviewer or manager checks a document against the code or checklist at G6–G8 (no device needed).

| ID | Given / When / Then | Verify | Covers |
| --- | --- | --- | --- |
| AC-1 | Given the repository, when the Turkish and English policy files are read, then each has `<html lang>` set to `tr` / `en`, exactly one `h1`, a viewport meta tag and no `<script>` element | auto | FR-1, NFR-2, NFR-3 |
| AC-2 | Given both policy files, when their text is checked, then each contains `CONTACT_EMAIL_TBD` and `PUBLISHER_TBD` in visible text (not in an HTML comment), plus an effective date | auto | FR-6, FR-7, FR-8, NFR-1 |
| AC-3 | Given both policy files, when their text is checked, then each names Photon, Apple, Google Routes, OSRM, Open-Meteo, OpenStreetMap, Google Maps and Google Forms | auto | FR-3 |
| AC-4 | Given the policy pages, when compared with the inventory in this document, then every statement in FR-2 (a)–(i), FR-3, FR-4 and FR-5 is present in both languages, says the same thing, and contains nothing the code does not do | review | FR-2–FR-5, NFR-9 |
| AC-5 | Given the language → policy URL mapping, when asked for tr, it returns the Turkish URL; for en, es, fr, hi and zh it returns the English URL; both are `https://` URLs on the repository's GitHub Pages host | auto | FR-1, FR-11 |
| AC-6 | Given all 6 locales, when typecheck and the locale tests run, then every new key (link label, clear label, confirm title, text and buttons, open-failed message, accessibility labels) exists and is non-empty in each | auto | NFR-6 |
| AC-7 | Given 2 stored recent trips plus `language` and `tutorial-seen`, when history is cleared, then `recent-trips` is gone (or reads as an empty list), the hook returns `[]`, and `language` and `tutorial-seen` are unchanged | auto (hook test, `tests/render-hook.ts`) | FR-13, FR-16 |
| AC-8 | Given the recent list is shown, when the user taps "Clear history" and then Cancel, then the list and storage are unchanged; when they confirm instead, the recent section disappears at once and is still gone after restarting the app | manual-ios, manual-android, manual-web | FR-13, FR-14 |
| AC-9 | Given no recent trips, when the home screen opens, then no clear control is shown | manual-ios, manual-android | FR-13 |
| AC-10 | Given a planned trip shown on the home-screen widget, when history is cleared, then the widget shows its empty state ("Plan a trip"); planning a new trip fills it again | manual-ios, manual-android | FR-15 |
| AC-11 | Given the app in Turkish, when the user opens the privacy link from the home screen (at most 2 taps), then the Turkish page opens; given English, Spanish or Chinese, the English page opens; then the user returns to the app in the same state | manual-ios, manual-android, manual-web | FR-10, FR-11 |
| AC-12 | Given airplane mode, when the user taps the privacy link, then the app shows a localized message or the browser's offline page and the app does not crash | manual-ios, manual-android | FR-12 |
| AC-13 | Given VoiceOver (iOS) or TalkBack (Android), when the user moves to the privacy link, the clear control and the confirmation, then each is announced with its localized label and role and can be activated | manual-ios, manual-android | NFR-7 |
| AC-14 | Given the published pages, when opened on a phone browser at 320 px width with JavaScript disabled, then the text is readable without horizontal scrolling, and the TR↔EN links work | manual-web | NFR-2, NFR-3, FR-9 |
| AC-15 | Given the change, when the diff is reviewed, then there is no new dependency, no `app.json` permission change and no new network call except opening the policy URL on tap | review | NFR-4, NFR-5 |
| AC-16 | Given `release.md` and the task checklist, then they contain the two placeholder release blockers, the Pages, App Store Connect and feedback-form steps, and the App Privacy draft marked "to be confirmed" | review | FR-17, FR-18 |
| AC-17 | Given `docs/knowledge/` after stage 8, then the voice-input follow-up (decision 6) is recorded | review | FR-19 |
| AC-18 | Given the whole change, when `npm test`, lint and typecheck run, then all pass, including the 77 baseline tests | auto | NFR-8 |

## Impact
| Area | Files / items | Change expected |
| --- | --- | --- |
| Policy pages | new static HTML (TR, EN) in a folder served by GitHub Pages; location chosen at stage 3 (see Risks) | new |
| Home screen | `src/app/index.tsx` (recent heading row, footer link) | clear control, link |
| Header / guide | `src/components/app-header.tsx` or `tutorial.tsx` (if the link goes there) | possible link |
| Hooks | `src/hooks/use-recent-trips.ts` | add clear |
| Lib | new or existing `src/lib` module for the policy URL mapping | new pure function |
| Widget | `src/widgets/update.ts`, `update.web.ts` (reset to `EMPTY_WIDGET`) | small addition |
| Strings | `src/lib/strings.ts` (tr, en), `src/lib/locales/{es,fr,hi,zh}.ts` | new keys |
| Storage keys | `recent-trips` removed on clear; `language`, `tutorial-seen` unchanged | behavior |
| Share text | none | none |
| Config | `app.json`, `app.config.js`: none expected; iOS privacy manifest check at stage 3 (task.md risk) | maybe |
| Tests | new: policy files (AC-1–3), URL mapping (AC-5), locales (AC-6), clear hook (AC-7); existing `features.test.ts` locale checks | new tests |
| README | "Son aramalar" (clearing), "Geri bildirim" (OS version, C-1), new "Gizlilik" section with the URL | update at stage 8 |
| Knowledge | `architecture.md` (storage, policy URL), `known-issues.md` (voice follow-up, form setting dependency), `decisions.md` (decisions 1, 5) | update at stage 8 |

## Conflicts with existing decisions or docs
- **C-1 (resolved 2026-12-23, balmonderb: option (a), disclose; no code change): feedback payload vs. PRD and README.** The PRD (Non-functional, Privacy) and README "Geri bildirim" say feedback sends "message, type, app version, date". The code also sends OS name and version (`feedback-button.tsx:42`). Options:
  - (a) keep the code; the policy and App Privacy answers disclose "OS name and version"; README updated now, PRD later (KI-1). **Recommended:** no code change, and it helps with bug reports.
  - (b) remove OS info from the payload to match the PRD; the policy lists only the four fields. This is a small code change and a loss of debugging information.
- **PRD "Searches … stay on the device" (non-blocking, noted).** Stored *recent* searches do stay on the device, but typed search text is sent to Photon. The policy follows the code. The PRD is out of date (KI-1).
- PRD/UX spec language lists (7 languages): superseded by D-005; the link label goes into the 6 current languages.
- No conflict with D-001 (no backend: the pages are static on GitHub Pages), D-002, D-004 (iOS, Android and web are covered) or AGENTS.md (logic in `src/lib`, no new dependency).

## Recommended track
L: it is the app's public data statement and store compliance (privacy), with a new user-facing control and widget behavior. Stakeholder approval at G1 and G2 is required (workflow §2).

## Assumptions
- One policy (not separate iOS, Android and web policies), with platform differences stated inline (for example "on iPhone, Apple Maps; on Android, Google Maps").
- The effective date is the date the page is first published. Stage 8 sets it, and the docs agent updates it if text changes before merge.
- A Google Routes key may be present in a release build, so the policy describes Google Routes as "if used".
- A Google Maps Android key will be set for the Android release, so the policy covers Google Maps on Android.
- Clearing history does not need an undo.
- Criteria marked "review" are document checks by the reviewer or manager, since no device or test applies.

## Risks and open questions
- **C-1 resolved:** disclose the OS name and version sent with feedback (balmonderb, 2026-12-23).
- **non-blocking:** Should the clear control and the privacy link sit where FR-10, FR-13 and FR-14 propose (text button in the "recent" heading with an in-app confirm modal; footer link on the home screen)? These are proposed defaults; stakeholders can change them at G1 without affecting the rest.
- **non-blocking (stage 3):** where the pages live. Publishing GitHub Pages from `/docs` would also publish `docs/sdlc/` and `docs/knowledge/` as web pages. The repository is public, so nothing secret is exposed, but it is untidy. A dedicated folder or a Pages workflow avoids this.
- **non-blocking (stage 3):** Apple's definition of "collected" data (real-time requests not retained by the developer) may change whether location is declared at all. Third-party map SDKs (Google Maps on Android) are outside Apple's form but belong in the policy. The iOS privacy manifest for AsyncStorage `UserDefaults` is already a risk in task.md.
- **non-blocking:** "Feedback not linked to identity" depends on the Google Form keeping email collection and sign-in off (README step 3). A form owner could change that without any code change. Suggest a checklist line.
- **non-blocking:** GitHub Pages is not enabled yet (task.md). AC-11 and AC-14 cannot pass until a stakeholder enables it.
- **Optional suggestion (not required):** link each third-party service's own privacy policy from the page.

## Knowledge updates proposed
- `architecture.md`: the policy URL and where it is defined; `recent-trips` can now be cleared; clearing resets the widget.
- `known-issues.md`: (1) the policy and App Privacy answers must change with any new data flow, for example voice input from PR #5 (decision 6); (2) the policy statement depends on the Google Form settings; (3) PRD and README understate the feedback payload (until C-1 is resolved and docs updated).
- `decisions.md` (stage 8): decisions 1 and 5 from task.md, and "clear history also resets the widget" if accepted.

## Handoff notes
- G1 needs approval from both Baran and balmonderb (track L), including an answer to C-1.
- For the architect: decide the Pages layout and URL (repository `Balmonderb/HavaTakip`, so `https://balmonderb.github.io/HavaTakip/...`), `expo-web-browser` vs `Linking`, a cross-platform confirm (not `Alert` alone, FR-14), and how the widget is reset (`updateTimeline`/`updateSnapshot` with `EMPTY_WIDGET`). Confirm the App Privacy draft and the privacy manifest against Apple's current documentation.
- For QA: AC-1 to AC-3 can read the HTML files with `node:fs` in a `node:test`, and AC-7 can use the hook test setup.
