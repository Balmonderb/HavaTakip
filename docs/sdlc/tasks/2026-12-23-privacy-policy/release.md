# Release — 2026-12-23-privacy-policy
- Agent: docs-release-engineer · Stage: 8 Documentation, 9 prepared · Status: complete for stage 8; stage 9 waits for the open items below
- Inputs read: task.md, requirements.md, design.md, implementation.md, test-report.md, review.md, checks.md, docs/knowledge/, README.md, the policy pages, `pages.yml`, the changed code, the privacy text of the PRD
- Date: 2026-12-30

## Documentation updated
| File | What changed |
| --- | --- |
| `README.md` | New "Gizlilik" section; "Geçmişi temizle" under "Son aramalar"; "Geri bildirim" now names the system name and version (C-1); widget, place search and folders |
| `docs/knowledge/architecture.md` | Clear flow, `widget-trip` key, shared stores, backups, request settings, short links, policy pages, how errors are read aloud |
| `docs/knowledge/testing.md` | Fake storage and widget, fresh store copies, what to do when a privacy test fails; screen tests (PR #17 review) |
| `docs/knowledge/decisions.md` | D-014 to D-019 |
| `docs/knowledge/known-issues.md` | KI-24 to KI-33 new (KI-32 and KI-33 from the PR #17 review); KI-1 (PRD privacy text) and KI-4 (Open-Meteo is free for non-commercial use only) extended; KI-8 corrected (some screen tests exist now) |

- **AC-17:** the voice input follow-up is KI-24. It names the policy, App Privacy and Data safety.
- **`remember()` race:** T-4 fixed only half of it. Screen and storage now agree, but older trips are still lost if a trip is planned before the first read ends. Recorded as KI-30.
- **PRD:** AC-16 and AC-17 name no PRD file, so it was not changed. Its outdated privacy text is noted in KI-1.

## Release notes
**Türkçe**
- Gizlilik politikası yayında: uygulamanın hangi veriyi hangi servise gönderdiğini plan ekranının en altındaki bağlantıdan okuyabilirsiniz.
- "Geçmişi temizle" ile son aramalarınızı ve widget'taki yolculuğu silebilirsiniz.
- Uygulamanın kendi istekleri artık çerez kullanmıyor ve telefondan yanıtların kopyasını saklamamasını istiyor.
- Plan ekranı, yer aramalarının siz yazarken Photon'a gönderildiğini söylüyor.

**English**
- The privacy policy is online: the link at the bottom of the Plan screen shows which data the app sends to which service.
- "Clear history" deletes your recent searches and the trip on the widget.
- The app's own requests no longer use cookies, and they ask the phone not to keep copies of the answers.
- The Plan screen says that place searches are sent to Photon while you type.

The first point is true only once the pages are published.

## Pull request description
Opened on 2026-12-30 at the request of balmonderb.

Title: **Add the privacy policy and Clear history**

```markdown
## What changed

The App Store and Google Play both need a public privacy policy. This adds one that matches the code, and lets people delete their history.

- **Policy pages** in Turkish and English (`docs/site/privacy/`). A new workflow publishes only that folder, only from `main`.
- **"Privacy policy" link** at the bottom of the Plan screen. Spanish opens the English page.
- **"Clear history"** beside the recent searches. It asks first, then deletes them and empties the widget.
- **A note under the destination field:** place searches are sent to Photon while you type.
- **iOS privacy manifest:** one new reason (`1C8F.1`) for the storage shared with the widget.
- **Tests** that fail when the code sends or stores something the policy does not describe.

**Changed after Baran's review:**
- The policy says how long services keep data, as far as we know, how to ask them for deletion, and how to stop sending data. One Turkish sentence is clearer.
- "Clear history" also shows when the recent trips cannot be read.
- New tests draw the Plan and Forecast screens with fake phone parts and catch all five breaks from the review.
- Two rare cases are recorded as known issues (KI-32, KI-33).

The cookie and cache settings that the policy relies on were already merged with PR #10. No new dependency or permission.

Task record: `docs/sdlc/tasks/2026-12-23-privacy-policy/`

## Please read

**Services text.** Baran approved it on PR #12 (2026-12-29) and recommended that a lawyer read the full policy before the store release.

**One sentence near it differs from the approved design.** The design said that the points on the route are sent as exact coordinates. The code does something else, so the page now says:

> **Exact coordinates:** the places and stops of your trip are sent to the route services as exact coordinates, or as a place name. This happens although the app does not read your phone's location. For the weather, points along your route, including its start and end, are sent, rounded to about 11 meters.

Only Open-Meteo gets the points along the route.

**Known limits:** `PUBLISHER_TBD` and `CONTACT_EMAIL_TBD` are still in the pages. Merging publishes them, so they must be filled in, or agreed on, before the merge. They block both stores in any case. The widget and share extensions have no privacy manifest yet, which blocks the first upload to Apple (KI-27).

## To decide together

@baranozanbulak, balmonderb would like to decide these two with you. They don't block the review, but they must be settled before the first store release.

1. **App name.** "HavaTakip" is not final yet. The name appears in the app, on the widget, in the policy and in the repository name.
2. **Website.** The policy address is built into the app, and it contains the repository name: `https://balmonderb.github.io/HavaTakip/privacy/…`. After a store release, renaming the repository breaks the link in installed apps.
   - **Our own domain:** the address stays the same whatever happens to the repository. It costs a yearly fee.
   - **GitHub Pages address:** free, but the repository name and owner must not change after the release.

Suggestion: choose the name first, then the domain. Until then the GitHub address is fine for testing; changing it later is a small edit in `src/lib/privacy.ts` and its test. The publisher name and contact email can be settled at the same time.

## Before merging

- [ ] `PUBLISHER_TBD` and `CONTACT_EMAIL_TBD` are filled in, or balmonderb and Baran agree that they may be public for now
- [ ] Admin: Settings > Pages > Source is "GitHub Actions"
- [ ] Admin: the `github-pages` environment allows only `main`
- [ ] Both dates on both pages are the publishing date (now 29 December 2026)
- [ ] The device checks below

## Checks

Results are in `checks.md` in the task record.

- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test` (195 pass)

`expo-doctor` fails: 8 packages are behind the versions it expects. This pull request does not change any package.

## Verify on each platform

Exact steps are in `test-report.md` in the task record, under "Manual verification checklist".

**iOS**

Done on an iPhone 18 Pro simulator (iOS 27.2), before the changes from Baran's review. The changes were then checked on a simulator of the same model and in Chrome: cancel, clear, restart, a failed read and a failed clear all pass. Nothing was tried on a real iPhone or on Android.
- [x] Clear history: cancel, tap outside, clear; the widget shows its empty text
- [x] Planning a trip works, and place search still works right after a clear
- [x] The built app's privacy manifest lists `CA92.1` and `1C8F.1`
- [x] Clean install, then place search and planning: no service address in the app's cache and no cookies (part of AC-25)
- [x] The same after opening short links and sharing a route from Apple Maps
- [x] After a clear and a restart, the list stays empty
- [x] A full Google link and a route shared from Apple Maps fill the form; short links without a route give a clear message
- [x] Labels and roles for VoiceOver are right; Apple's automatic accessibility audit reports nothing
- [ ] Feedback: the build has no form address, so nothing could be sent

On a real iPhone:
- [ ] Clear history and the widget (AC-8 to AC-10); the button after a failed read (AC-34)
- [ ] Privacy link, also in airplane mode (AC-11, AC-12)
- VoiceOver (AC-13, AC-33): **not tested, waived by balmonderb** on 2026-12-30. The clear dialog is built like the language menu, which passed with VoiceOver on a real iPhone.
- [ ] Google and Apple short links, and feedback (AC-26)

**Android** (Baran; nothing has been tried on Android yet)
- [ ] Clear history and the widget; an old link does not bring the trip back (AC-8 to AC-10); the button after a failed read (AC-34)
- [ ] Old link after a restart (KI-32): open a trip link, clear, let Android close the process, reopen from recents. Does the widget stay empty?
- [ ] A second Plan screen does not bring old searches back
- [ ] Privacy link, also in airplane mode and without a browser (AC-11, AC-12)
- [ ] TalkBack: link, button, dialog, both errors, search note (AC-13, AC-33)
- [ ] Dialog: status bar icons, largest text, display size change
- [ ] Short links and feedback (AC-26)
- [ ] No cookies or saved answers, and nothing left after a clear (AC-25, AC-27)
- [ ] Backup and reinstall

**Web**
- [ ] Clear history; the link opens a new tab (AC-8, AC-11)
- [ ] Search, route, weather and map without a CORS error (AC-28)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

## Draft reply to Baran's review (PR #17)
For balmonderb to post as a comment, after the commits are pushed. Not sent.

```markdown
@baranozanbulak Thanks for the review. All your points were valid. The changes are in `d1bbc7c` and `4551232`; later commits update documents and test helpers. We checked them in Chrome and on an iPhone simulator, but not on a real iPhone or on Android.

**Changed**

- **Deletion and retention:** both pages now say that Open-Meteo deletes its logs after 90 days, that we do not know exactly how long the others keep data, how to ask a service for deletion, and how to stop sending data. Feedback stays separate, because we delete it ourselves after 12 months.
- **Hidden button:** "Clear history" now also shows when the recent trips cannot be read.
- **Turkish sentence:** "tanıtmaz" is gone (new text below).
- **Test gaps:** new tests draw the Plan and Forecast screens with fake phone parts. We repeated your five breaks, and each one now fails at least one test. The manual checklist covers them too.
- **Old link on Android:** not fixed, but recorded as a known issue (KI-32). The steps for your Android check are in `test-report.md`, under "Old link after a restart".

We also recorded KI-33, a very rare case: if the stored list of trips is damaged, it is read as empty, so the button can still be hidden.

**Two texts differ from your wording. Are they OK for you?**

1. Retention: we added "their privacy policies may give periods". The komoot policy we link to says that IP addresses are kept for 90 days, so "we do not know" alone could look wrong.
   > Apart from feedback, we do not know exactly how long the other services keep what they receive; their privacy policies may give periods.

   > Geri bildirim dışında, diğer servislerin aldığı verileri tam olarak ne kadar süre sakladığını bilmiyoruz; gizlilik politikalarında süreler yazıyor olabilir.
2. The sentence about the app name and version:
   > Bu bilgi, kim olduğunuzu ya da hangi telefonu kullandığınızı göstermez.

**Still open before the merge**

- [ ] Android checks, on your side: above all AC-25 and TalkBack, and now KI-32
- [ ] `PUBLISHER_TBD` and `CONTACT_EMAIL_TBD`: fill them in, or agree together that they may be public for now
- [ ] Both dates on both pages: set them to the real publishing date
- [ ] GitHub settings: Pages source "GitHub Actions", and `github-pages` limited to `main`. On 2026-12-30 the GitHub API showed no Pages site and no `github-pages` environment, so this still has to be set up
```

## Store answers (drafts)
From design.md "Store answers", where the category names and definitions were read on the official pages on 2026-12-29 (stage 3), through a tool that summarizes. **Whoever fills in the forms compares the wording with the linked pages once more.**

Policy address for both stores: `https://balmonderb.github.io/HavaTakip/privacy/en/` (Turkish: `…/privacy/tr/`). It works only after publishing, and only while the repository keeps its name (P5).

### Apple App Privacy
Source: [App privacy details](https://developer.apple.com/app-store/app-privacy-details/).

| Data type | Purpose | Linked to the user | Tracking | Why |
| --- | --- | --- | --- | --- |
| Search History | App Functionality | No | No | The search text goes to Photon; we do not know how long it is kept |
| Precise Location | App Functionality | No | No | Cautious. The app never reads the phone's location, but it sends exact places to the route services and points rounded to about 11 m to Open-Meteo, which keeps logs for 90 days |
| Customer Support (User Content) | App Functionality | No | No | The feedback message |
| Other Diagnostic Data | App Functionality | No | No | System name and version in feedback |

- **Tracking: No.** This holds only if the build contains the cookie fix (D-015).
- **Not declared:** the app name and version in requests. No type matches, and they are the same for all users.

### Google Play Data safety
Sources: [Data safety form](https://support.google.com/googleplay/android-developer/answer/10787469), [User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311), [Maps SDK disclosure](https://developers.google.com/maps/documentation/android-sdk/play-data-disclosure).

| Data type | Collected | Shared | Required? | Purpose | Source |
| --- | --- | --- | --- | --- | --- |
| Precise location | yes | yes | required | App functionality | places, stops and route points |
| In-app search history | yes | yes | required | App functionality | Photon |
| Other user-generated content | yes | no | optional | App functionality | feedback |
| Diagnostics | yes | yes | required | App functionality, Analytics | Maps SDK; system version in feedback |
| Crash logs | yes | yes | required | Analytics | Maps SDK |
| App interactions | yes | yes | required | Analytics | Maps SDK (moving and zooming the map) |
| Device or other IDs | yes | yes | required | Analytics | Maps SDK identifier |

- **Ephemeral:** "No" for every type, route data included. Open-Meteo keeps logs for 90 days, and we have no evidence for the others.
- **Shared:** "yes" is the cautious answer; we do not rely on Google's exceptions.
- **Encrypted in transit:** the app's own requests use HTTPS. Confirm it for the Maps SDK before answering "Yes".
- **Users can request deletion:** "No" is the cautious answer. We can delete feedback on request, but not what the services hold.
- **Not declared:** the app name and version in requests.

### Compared with the final pages
No contradiction found. Two points for the person who fills in the forms:
- The pages say that Google's map SDK also collects the **IP address**. The draft has no row for it. Check on Google's disclosure page whether it needs one.
- The pages offer to delete feedback on request, while the draft answers "No" to deletion. Both are true, because the form asks about all data.

## Release readiness
Status as in the gate table of task.md, filled in by the manager.

| Gate | Status | Evidence |
| --- | --- | --- |
| G1 Requirements ready | PASS | task.md, 2026-12-28 |
| G2 Design ready | PASS | task.md, 2026-12-29 |
| G3 Implementation complete | PASS | task.md, 2026-12-29 |
| G4 Automated checks pass | PASS | [checks.md](checks.md) |
| G5 Acceptance verified | PASS (automatic part) | [test-report.md](test-report.md), 15 automatic criteria PASS, 12 manual ones with steps |
| G6 Review clear | PASS | [review.md](review.md), last round APPROVE, all five findings resolved |
| G7 Docs updated | PASS | this file; AC-16 and AC-17 reviewed by the manager |
| G8 Ready for review | PASS | device checks stay open and block the merge, not the pull request |

Final automated checks are in [checks.md](checks.md). This earlier run also had expo-doctor:

- Commit: `ae65cc4` on `feature/privacy-policy-pages`
- Uncommitted changes: 5 uncommitted file(s) included: README.md, docs/knowledge/architecture.md, docs/knowledge/decisions.md, docs/knowledge/known-issues.md, docs/knowledge/testing.md
- Run at: 2026-12-29T21:08:04.716Z · node v26.14.0 on darwin

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.3s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.3s | no errors |
| test | `npm test` | PASS | 0 | 0.8s | 171 tests: 171 pass, 0 fail |
| expo-doctor | `npx expo-doctor` | **FAIL** | 1 | 2.0s | failed (see output) |

**Overall: FAIL**, only because of expo-doctor: 19 of its 20 checks pass. The other one says that 8 packages are behind the versions it expects: `@expo/ui`, `expo`, `expo-linking`, `expo-router`, `expo-sharing`, `expo-splash-screen`, `expo-widgets`, `react-native-worklets`. This branch does not change `package.json`. Updating is a dependency change and needs its own task.

**Simulator checks** (manager, iPhone 18 Pro, iOS 27.2, `d195974`, before the PR #17 review round; that round changed `src/app/index.tsx` and `src/hooks/use-recent-trips.ts`, which were checked separately, see the end of this list):
- Pass: planning, cancel, outside tap and clear; place search after the clear returns results; the widget shows its empty text.
- The built app's `PrivacyInfo.xcprivacy` lists `CA92.1` and `1C8F.1` for `UserDefaults`.
- AC-25, first part, on a clean install: after a place search and planning a trip, no file in `Library` holds a service address, and there is no `Cookies` folder. The data of older builds on the same simulator did hold such addresses, so the search finds them. Later the same day: short links and a route shared from Apple Maps, same result. Feedback was **not** tried, because the build has no form address.
- PR #17 review round, `864c0e5`, by a test agent: iPhone 18 Pro simulator (iOS 27.2, Release build) and headless Chrome. Cancel, clear, restart, no button when there is nothing to clear, AC-34 (trip written straight into the storage, failed read forced in the code) and a forced clear failure: pass on both. Place search, route and weather work on both. Policy pages at 320 px in Chrome: no sideways scrolling, the new link works. Not tried: VoiceOver, the widget on the home screen, the privacy link, feedback. Seen on the simulator, cause unknown: the map background stayed an empty grid, and the first place search after installing failed once.

Nothing has been tried on Android or on a real iPhone.

## Manual steps remaining
### Before the merge
- [ ] Admin: set the Pages source to "GitHub Actions". Otherwise the first publishing run fails
- [ ] Admin: limit the `github-pages` environment to `main` (AC-32)
- [ ] Fill in both placeholders, or balmonderb and Baran agree that they may be public for now
- [ ] Set both dates on both pages to the publishing date. They are 29 December 2026 now
- [ ] Android checks (Baran): [test-report.md](test-report.md#android). QA counts these as blocking for the merge, above all AC-25 and TalkBack
- [ ] Android, from the PR #17 review: try whether an old link fills the widget again after a clear, a closed process and reopening from recents (KI-32; steps in [test-report.md](test-report.md#android))
- [ ] iPhone checks on a real iPhone, and AC-25 and AC-27 on the simulator: [test-report.md](test-report.md#iphone)
- [ ] On a real iPhone, four things seen on the simulator on 2026-12-30, cause unknown and outside the changed code: the map background loads (it stayed an empty grid); the first place search after installing works (it failed once); fast typing loses no letters just after the keyboard opens; "Gizlilik politikası" can be scrolled clear of the "En iyi hava saatini bul" button
- [ ] Baran and balmonderb talk about the open decisions: publisher name and contact email, or publishing the placeholders for now; the publishing date; the app name and website (P5)
- [ ] Web checks: [test-report.md](test-report.md#web)
- [ ] Baran and balmonderb have seen the changed sentence about exact coordinates (pull request text)
- [x] Push the branch and open the pull request, after a stakeholder agrees
- [ ] Merge (stakeholders)

### After the merge
- [ ] The workflow run is green and both pages open without signing in; the other checks are under [After publishing](test-report.md#after-publishing)
- [ ] Testers with an older build uninstall it and install the new one. On Android they clear the app's storage first (KI-29)

### Before the stores
**These block submission to both the App Store and Google Play:**
- [ ] **Release blocker:** replace `CONTACT_EMAIL_TBD` with the real contact email, on both pages
- [ ] **Release blocker:** replace `PUBLISHER_TBD` with the publisher, on both pages

No test stops a release that still has these placeholders.

**This blocks the first upload to Apple, TestFlight included:**
- [ ] Privacy manifests for the widget and share extensions (KI-27, separate task)

**Decisions and reading, by people:**
- [ ] Decide the app name (balmonderb and Baran)
- [ ] Decide whether the repository keeps its name and owner, or use a custom domain (P5). After the release, a new name breaks the link in installed apps
- [ ] Name who deletes feedback 12 months after it arrives: ________
- [ ] A lawyer reads the full policy, as Baran recommended, and advises on KVKK and GDPR sections. Also ask:
  - whether the page should mention the crash and usage data that Apple and Google give publishers (review.md);
  - whether places typed by European users may go to Google (design.md, Risks);
  - whether the Google Maps notice in the policy is enough, because the app has no terms of service (design.md, section 1)
- [ ] A named person reads the privacy policy of every service, FOSSGIS and Google first, and confirms that the services text still fits: ________

**The release build:**
- [ ] It contains PR #11 and the cookie and cache fix (FR-21), and AC-25 to AC-27 passed on it or on a build of the same commit
- [ ] The feedback form is configured in it (`EXPO_PUBLIC_FEEDBACK_FORM_URL`), and a test message arrives
- [ ] The Google Form does not collect email addresses and does not require sign-in

**In the store consoles:**
- [ ] App Store Connect: enter the policy address and the App Privacy answers
- [ ] Google Play Console: enter the policy address and the Data safety answers
- [ ] `eas build` and store submission, by a person

`version` in `app.json` (1.0.0) does not need a bump for this pull request; decide it when a release is prepared.

## Assumptions
- D-014 to D-019 and KI-24 to KI-33 are free. No branch in this clone uses them; whichever branch merges second renumbers if needed.

## Risks and open questions
- **blocking for the merge:** the Android checks. Cookies and cache on Android are known only from source code.
- **blocking for the stores:** the items under "Before the stores".
- **non-blocking:** expo-doctor fails on package versions, see above.

## Knowledge updates proposed
None; the accepted ones are applied. The notes on errors read aloud and on expo-sharing are in architecture.md instead of testing.md, because they are rules for app code.

## Handoff notes
- The complete checklist (FR-18) is in this file; task.md has only the main lines. The separate task for the extension manifests is not recorded as opened.
- Stage 8 found no problem in the app code, the tests or the pages. The PR #17 review did; its findings and routing are in [task.md](task.md) (T-8 to T-10). Known issues from it: KI-32 and KI-33.
