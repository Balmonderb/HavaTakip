---
id: 2026-12-23-privacy-policy
title: Privacy policy for the App Store, with an in-app link and clear history
type: feature
track: L
stage: 9 release readiness
status: ready-for-review
branch: feature/privacy-policy-pages
base: main
requested_by: balmonderb
created: 2026-12-23
updated: 2026-12-30
---

# Privacy policy for the App Store, with an in-app link and clear history

## Objective
Publish a public privacy policy (Turkish and English first) that matches what the app really does with data, link to it from inside the app, let users clear their stored trip history, and prepare the Apple App Privacy answers for App Store Connect. Apple requires a privacy policy URL and accurate privacy answers before an App Store submission. Google Play requires the same through its Data safety form (added 2026-12-26 after Baran's review; D-004).

## Request
> balmonderb, 2026-12-23:
> "New task: add a privacy policy for the App Store.
> 1. Switch to main, pull the latest, and create a new branch called privacy-policy.
> 2. First, check the code and list every kind of data the app uses or sends (location, routes, microphone/voice, stored trips, which third-party services get what). Don't write anything yet; show me the list and a short plan.
> 3. The plan should cover: a public privacy policy page (GitHub Pages from this repo), a link that's easy to find inside the app, Turkish and English text first (other languages later), and the Apple App Privacy answers we'll need in App Store Connect.
> If PR #9's workflow is merged, follow it."

> balmonderb, 2026-12-23 (after the data inventory and plan below): "Plan approved. Answers:
> 1. Contact: the app name isn't final yet, so use a clear placeholder for the email (e.g. CONTACT_EMAIL_TBD) plus the feedback form. Add "set the real contact email" to the release checklist as a blocker before App Store submission.
> 2. Add a "clear history" button in this task.
> 3. Publisher: use a placeholder too (e.g. PUBLISHER_TBD); we'll fill it in when the app name and Apple Developer account are decided. Add this to the release checklist as well.
> 4. App Privacy: go with your recommendation (location: app functionality, not linked to identity, no tracking; feedback: user content, not linked, no tracking). Confirm against Apple's current rules in the design stage.
> Also note in the requirements: if voice input (PR #5) comes back, the policy must be updated.
> Create the task record, ask Baran to approve the requirements too, and tell me exactly what to type to resume in a new session."

## Track
L: a privacy change and the app's public data statement, a new user-facing control (clear history) and link, store compliance. Stakeholder approval is needed at G1 and G2 (both Baran and balmonderb).

The branch is named `privacy-policy` as the stakeholder asked, not `feature/privacy-policy` (workflow §8.2). Its upstream was unset so a plain `git push` cannot target `main`.

## Baseline
Automated checks on the base before any change: `lint PASS (no problems), typecheck PASS (no errors), test PASS (77 tests: 77 pass, 0 fail)` at `4337b86` (run-gates.ts, 2026-12-23).

## Data inventory (manager, read-only, at 4337b86)
Input for the requirements analyst; verify against the code, do not trust it blindly.

Not present: accounts, backend (D-001), analytics, crash reporting, ads, tracking; device location (no permission, no location API; places are typed or shared in); microphone or speech (voice input was only in the closed PR #5).

Sent off the device (each request also exposes the IP address to that service):
| Feature | Receiver | Data | Code |
| --- | --- | --- | --- |
| Place search | Photon (komoot) | search text, language | `src/lib/places.ts` |
| Routing (iOS) | Apple MapKit | stop coordinates or address text (MKLocalSearch), departure time, avoid tolls/highways | `modules/apple-routing/ios/AppleRoutingModule.swift` |
| Routing (if a Google key is set) | Google Routes API | the same, plus the app's API key | `src/lib/routing.ts` |
| Routing fallback | OSRM public server | stop coordinates in the URL | `src/lib/routing.ts` |
| Weather along the route | Open-Meteo | route points (4 decimals, about 11 m) and time window | `src/lib/weather.ts` |
| Map display | Apple Maps (iOS), Google Maps SDK (Android, only with a key), OpenStreetMap tiles (web) | visible map area | `src/components/route-map*`, `app.config.js` |
| Shared map links | Google / Apple | short links (`maps.app.goo.gl`, `goo.gl`, `maps.apple`) are fetched to read the full route | `src/lib/maps-link.ts` |
| Feedback | Google Forms | message, type, app version, date; only when the user sends it | `src/lib/feedback.ts` |

On the device only: last 3 trips (place names, coordinates, stops, avoid options; AsyncStorage `recent-trips`), language (`language`), tutorial seen (`tutorial-seen`), widget snapshot of the current trip (title, weather rows; expo-widgets), shared text held in memory (`src/lib/shared-inbox.ts`). There is no way to clear history today except uninstalling.

Corrections (2026-12-26, PR #10 review; checked in the installed packages and the vendors' documentation):
- **OS backups.** Android Auto Backup is on (`app.json` does not set `allowBackup`, Expo defaults it to `true`), so AsyncStorage and the widget's SharedPreferences can be copied to the user's Google Drive and come back after a reinstall. On iOS, AsyncStorage excludes itself from backups by default (`RNCAsyncStorage.mm:519-527`); only the widget timeline (App Group UserDefaults) may be included.
- **Google Maps SDK (Android).** It collects more than the visible map area: device and OS details, crash traces, IP address and a pseudonymous SDK identifier ([Google's disclosure](https://developers.google.com/maps/documentation/android-sdk/play-data-disclosure)). "No analytics or crash reporting" is true of the app's own code only.
- **App version (2026-12-27, PR #11).** Once PR #11 is merged, the app's own requests on iOS and Android carry `User-Agent: HavaTakip/<version>`: Photon, Google Routes, OSRM, Open-Meteo, Google Forms and the short Maps links. Apple MapKit, the map displays and web do not get it. The table lists the app version only for feedback.
- **Cookies (2026-12-27, Baran's second review).** The app's own requests store cookies and send them back. Google sets `NID`; Apple sets `analytics`, `shld-id` and `mp_shld_btm` (found on a simulator).
- **HTTP cache (2026-12-27).** Responses stay on the phone with their addresses, which hold search text and coordinates: 83 on an iOS simulator, the oldest from 2026-12-12. Android: from source code only.
- **Shared text (2026-12-27).** Not only in memory: on iOS it is stored in the App Group until the app reads it. On web, the trip is in the page address and browser history.

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | requirements-analyst | done, approved 2026-12-28 | requirements.md |
| 3–4 Design and plan | mobile-architect | done; approved by both, revised after Baran's review | design.md |
| 5 Implementation | software-developer | done (T-1 merged with PR #10; T-2 to T-7 on this branch) | implementation.md |
| 6 Testing | qa-engineer | automatic part done; device checks open | test-report.md, checks.md |
| 7 Review | code-reviewer | done, APPROVE | review.md |
| 8 Documentation | docs-release-engineer | done | release.md |
| 9 Release readiness | docs-release-engineer, manager | done; push and pull request wait for a stakeholder | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | PASS | requirements.md (22 FR, 9 NFR, 29 AC, all testable). balmonderb approved it with all decisions on 2026-12-27; Baran approved `e006295` with G1-a, G1-b, G1-c and decisions 9 and 10 in the PR #10 review | 2026-12-28 |
| G2 Design ready | PASS | balmonderb approved the first version, Baran approved it with four changes (PR #10 review of `9120944`); all four are made. Baran accepted the services text (P4) on PR #12, 2026-12-29 | 2026-12-29 |
| G3 Implementation complete | PASS | T-1 to T-7 `d195974`; T-8 to T-10 `d1bbc7c`, `4551232`; implementation.md | 2026-12-30 |
| G4 Automated checks pass | PASS | checks.md (195 tests) | 2026-12-30 |
| G5 Acceptance verified | PASS for all 15 automatic criteria; manual ones open; VoiceOver on a real iPhone waived by balmonderb | test-report.md | 2026-12-30 |
| G6 Review clear | PASS | review.md, APPROVE for `d6c4fea` and, in the PR #17 round, for `4551232`; no open findings | 2026-12-30 |
| G7 Docs updated | PASS | release.md, D-014 to D-019, KI-24 to KI-33 | 2026-12-30 |
| G8 Ready for review | PASS; device checks block the merge | release.md, checks.md | 2026-12-30 |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |
| T-1 | `src/lib/{http,maps-link}.ts`, `tests/http.test.ts` | software-developer | done; phone and web checks open (AC-25 to AC-28) |
| T-2 | `docs/site/privacy/**`, `.github/workflows/pages.yml` | docs-release-engineer | done |
| T-3 | `src/lib/{privacy,strings}.ts`, `src/lib/locales/es.ts`, `tests/privacy-texts.test.ts` | software-developer | done |
| T-4 | `src/hooks/{use-recent-trips,use-widget-trip}.ts`, `src/widgets/update.ts`, `src/widgets/update.web.ts`, `src/app/result.tsx`, `tests/fake-async-storage.ts`, `tests/{use-recent-trips,use-widget-trip}.test.ts` | software-developer | done; device checks with the button after T-5 |
| T-5 | `src/components/{confirm-dialog,clear-history,privacy-link,button}.tsx`, `src/app/index.tsx` | software-developer | done |
| T-6 | `app.json`, `tests/app-config.test.ts` | software-developer | done |
| T-7 | `tests/{privacy-policy,data-inventory}.test.ts` | software-developer | done |
| T-8 | `src/hooks/use-recent-trips.ts`, `src/app/index.tsx`, `tests/use-recent-trips.test.ts` | software-developer | done |
| T-9 | `docs/site/privacy/{tr,en}/index.html`, `docs/knowledge/known-issues.md` | docs-release-engineer | done |
| T-10 | other files in `tests/`, `test-report.md` | qa-engineer | done |

## Decisions
| # | Decision | By | Date | Recorded in decisions.md? |
| --- | --- | --- | --- | --- |
| 1 | Public page: GitHub Pages from this repo; Turkish and English first. The app keeps Turkish, English and Spanish (both stakeholders, PR #12, 2026-12-29); Spanish links to the English page | balmonderb | 2026-12-23 | at stage 8 |
| 2 | Contact: placeholder `CONTACT_EMAIL_TBD` plus the in-app feedback form; the real email is a release blocker | balmonderb | 2026-12-23 | no (task only) |
| 3 | Publisher: placeholder `PUBLISHER_TBD` until the app name and Apple Developer account are decided; a release blocker | balmonderb | 2026-12-23 | no (task only) |
| 4 | Clear history button is in scope of this task | balmonderb | 2026-12-23 | no (task only) |
| 5 | App Privacy: location = app functionality, not linked to identity, no tracking; feedback = user content, not linked, no tracking. To be confirmed against Apple's current rules at stage 3 | balmonderb | 2026-12-23 | at stage 8 |
| 7 | C-1: feedback's OS name and version are disclosed in the policy and App Privacy answers; the payload is unchanged | balmonderb | 2026-12-23 | at stage 8 (README "Geri bildirim") |
| 8 | Defaults accepted: clear button in the "recent" heading with a confirm that works on web; clearing empties the widget and keeps language and tutorial-seen; privacy link at most 2 taps from home; tr → Turkish page, other languages → English | balmonderb | 2026-12-23 | no (task only) |
| 9 | Backups: the policy says the data may be in the phone's OS backup; `allowBackup` stays at its default (no `app.json` change) | proposed by manager from Baran's options; confirmed by balmonderb 2026-12-27 and Baran 2026-12-28 | 2026-12-26 | no (task only) |
| 10 | Google Play Data safety draft and Play Console steps are in scope | requested by Baran; confirmed by balmonderb 2026-12-27 | 2026-12-26 | at stage 8 |
| 11 | The app's own requests use no cookies and no HTTP cache (FR-21), instead of disclosing them | proposed by manager from Baran's options; confirmed by balmonderb 2026-12-27 and Baran 2026-12-28 (G1-a) | 2026-12-27 | at stage 8 |
| 12 | Feedback is deleted 12 months after it arrives; only the people who run the app can read it | proposed by manager; confirmed by balmonderb 2026-12-27 and Baran 2026-12-28 (G1-b) | 2026-12-27 | no (task only) |
| 13 | "Clear history" is also shown when only the widget holds a trip | confirmed by balmonderb 2026-12-27 | 2026-12-27 | no (task only) |
| 6 | If voice input (PR #5) returns, the policy and App Privacy answers must be updated | balmonderb | 2026-12-23 | at stage 8 (known-issues or decision) |

## Risks and blockers
- GitHub Pages is not enabled for the repository (API 404 on 2026-12-23). A stakeholder enables it in the repository settings; the repository is public, so the free plan works.
- The App Privacy answers depend on Apple's current definitions of "collected" data; stage 3 confirms them against Apple's documentation.
- Google Play's Data safety form counts data sent by SDKs and to third parties as "collected", so its answers can differ from Apple's; stage 3 confirms them against Google's documentation.
- An iOS privacy manifest may be needed for AsyncStorage's use of `UserDefaults` (required-reason API); stage 3 checks what Expo already provides.

## Open questions
| # | Question | Blocking? | Asked | Answer |
| --- | --- | --- | --- | --- |
| 1 | Contact for the policy | yes | 2026-12-23 | `CONTACT_EMAIL_TBD` placeholder plus the feedback form (balmonderb) |
| 2 | Add a clear history button? | yes | 2026-12-23 | yes, in this task (balmonderb) |
| 3 | Publisher named in the policy | yes | 2026-12-23 | `PUBLISHER_TBD` placeholder (balmonderb) |
| 4 | App Privacy answers | yes | 2026-12-23 | manager's recommendation, confirm at stage 3 (balmonderb) |
| C-1 | Feedback also sends the OS name and version (`feedback-button.tsx:42`), which the PRD and README leave out. Disclose it (recommended, no code change) or remove it from the payload? | yes | 2026-12-23 | disclose in the policy and App Privacy answers; no code change (balmonderb, 2026-12-23) |
| 5 | Accept the proposed defaults: clear button in the "recent" heading with an in-app confirm (works on web), privacy link at most 2 taps from home, tr → Turkish page and other languages → English, clearing also empties the widget | no | 2026-12-23 | accepted as proposed (balmonderb, 2026-12-23) |
| G1-a | Fix cookies and the HTTP cache in code (recommended), or disclose them? | yes | 2026-12-27 | fix in code (balmonderb, Baran) |
| G1-b | How long is feedback kept, and who can read it? Recommended: 12 months, only the people who run the app | yes | 2026-12-27 | as recommended (balmonderb, Baran) |
| G1-c | Did anyone outside the team get a build? If not, testers reinstall and no cleanup code is needed | no; before release | 2026-12-27 | no (balmonderb, Baran) |
| 6 | Show "Clear history" also when only the widget holds a trip? Recommended: yes | no | 2026-12-27 | yes (balmonderb) |
| P1 | Approve the design and plan (G2)? | yes | 2026-12-29 | yes (balmonderb; Baran with four changes, 2026-12-29) |
| P2 | Add one privacy manifest entry to `app.json` for the storage shared with the widget, and make a separate task for the widget and share extensions? Recommended: yes to both | before T-6 | 2026-12-29 | yes to both (balmonderb, Baran, 2026-12-29); the separate task blocks the first upload, TestFlight included |
| P3 | Add a GitHub workflow that publishes only the policy folder (an admin sets the Pages source to "GitHub Actions")? Recommended: yes | before merging | 2026-12-29 | yes (balmonderb; Baran with safeguards, 2026-12-29) |
| P4 | Say in the policy that the services follow their own policies and we have no contract with them? Recommended: yes | before the store | 2026-12-29 | first wording: Baran no. Baran's new wording: balmonderb yes (2026-12-29). It was then corrected in design.md section 1; balmonderb: yes (2026-12-29); Baran: yes (PR #12, 2026-12-29) |
| P5 | Will the repository keep its name and owner after release? Decide with the app name | before the store | 2026-12-29 | open; decided with the app name |
| P6 | One line on the Plan screen: place searches are sent to Photon while you type? Recommended: yes | before T-3 | 2026-12-29 | yes (balmonderb, 2026-12-29; suggested by Baran) |
| P7 | Open only `goo.gl/maps/` links instead of every `goo.gl` address? Recommended: yes | before T-1 (links) | 2026-12-29 | yes (balmonderb, 2026-12-29; suggested by Baran) |

## Stakeholder feedback
| Date | From | Feedback (verbatim) | Evaluation | Routed to |
| --- | --- | --- | --- | --- |
| 2026-12-23 | balmonderb | "C-1: disclose the OS name and version in the policy; no code change. The defaults are OK: clear-history button in the recent heading with a confirmation that works on web, clearing also empties the widget, language and tutorial are kept, privacy link at most 2 taps away, Turkish page for Turkish and English for the other languages. Yes, push privacy-policy and open a draft PR with a short summary of the requirements, asking Baran to approve G1." | answers recorded; requirements approved by balmonderb | G1 (Baran pending) |
| 2026-12-23 | balmonderb | see the second quote under Request | all answers reasonable and low risk; placeholders keep the work moving while the app name is open | stage 2 |
| 2026-12-24 | Baran | PR #10 review, finding 1: "the policy would make two false claims (FR-4, FR-5)": stored data can leave the device in OS backups and come back after a reinstall | valid on Android. On iOS it holds only for the widget data, because AsyncStorage excludes itself from backups. Fixed with accurate wording, Baran's first option; `allowBackup=false` not chosen (an `app.json` change, and some devices still allow device-to-device transfer) | stage 2 |
| 2026-12-24 | Baran | PR #10 review, finding 2: "Google Play is not in scope": no Data safety answers or Play Console steps | valid (D-004). Also showed that "no analytics, crash reporting" is untrue of Google's map SDK on Android; that wording is corrected too | stage 2 |
| 2026-12-24 | Baran | PR #10 review, finding 3: "\"Clear history\" can be undone if it runs during the first load" | valid as a requirement on the hook. The example is not reachable as written: the button is hidden until the load fills the list. Cheap to guarantee, so required and tested | stage 2 |
| 2026-12-27 | balmonderb | "add the app version to the privacy policy requirements in #10" | valid: PR #11 sends the app name and version to every service called through `request()`, while FR-3 listed the version only for feedback. Baran agreed in the PR #11 discussion. Wording only, no app code; small path (workflow §6), so the manager edited requirements.md | stage 2 |
| 2026-12-27 | balmonderb | "Yes, I approve the updated requirements, including both decisions: Android backups stay on (explained in the policy), and the Google Play Data safety answers are part of this task. Please update the PR description too. Do not merge; wait for Baran's approval." | approval of the revised version recorded (decisions 9 and 10) | G1 (Baran pending) |
| 2026-12-27 | Baran | PR #10 second review, finding 1: "Google cookies are kept and sent back, and the requirements do not mention them" | valid, and wider: Apple links set cookies too. Fix proposed in code (FR-21), Baran's first option | stage 2 |
| 2026-12-27 | Baran | PR #10 second review, finding 2: "searches and routes are also cached on the phone, and \"Clear history\" does not remove them" | valid; confirmed on an iOS simulator. Fix proposed in code (FR-21); difference 7 corrected | stage 2 |
| 2026-12-27 | Baran | PR #10 second review, 3 minor points (app link as a source of places, `key={scale}`, stale handoff note) | valid; all in requirements.md. The app link can also leave a trip on the widget (open question 6) | stage 2 |
| 2026-12-27 | balmonderb | "check with all agent to solve this problems" | four agents checked the findings, then the requirements were revised | stage 2 |
| 2026-12-27 | balmonderb | "yes to all, push it and reply to baran" | agreed to fix in code, 12 months of feedback, no outside builds, and the clear control for a widget-only trip; push and replies authorized | G1 (Baran pending) |
| 2026-12-28 | Baran | PR #10 review of `e006295`: G1 approved, all five decisions answered yes, nobody outside the team has a build; two text corrections (FR-14, difference 12) | both valid, made on 2026-12-29 | stage 2, by the manager |
| 2026-12-29 | balmonderb | "you can choose all problems wit agent for just my branch" | Baran's corrections made and pushed; the design may start | stage 3 |
| 2026-12-29 | Baran | PR #10: "both corrections are right, and G1 stays approved"; outdated G1 text in requirements.md and the PR description; a trip removed with "Clear history" must never come back on the widget (PR #12, FR-22) | text corrected; the design already covers the widget ("Working with PR #12") | stage 2, by the manager |
| 2026-12-29 | balmonderb | "Yes to all four privacy questions. PR #10: fix the two old texts, push the design and ask Baran to approve it." | design approved, P2 to P4 yes | G2 (Baran pending) |
| 2026-12-29 | Baran | PR #10 review of `9120944`: G2 approved with four changes before code, and a list for the stores | checked against code and official pages; the changes are made, the services text needed corrections | stage 3 |
| 2026-12-29 | balmonderb | "Yes I agree" (Baran's new wording for the services) | the corrected version is shown again before use | P4 |
| 2026-12-29 | balmonderb | "yes to all three, push it and ask Baran" (corrected services text, search note, only `goo.gl/maps/` links) | recorded as P4, P6 and P7 | T-1, T-3 |
| 2026-12-30 | Baran | PR #17 review of `9847bb9`: no blocking bug, not an approval. Policy lacks service-side deletion and retention; clear button hidden when the recent-trips read fails; "tanıtmaz" unclear; an old link can refill the Android widget after a restart; five deliberate code breaks pass the tests | all checked against the code and valid. Deletion text: Baran's proposal, with feedback kept separate (12 months). Old link: known issue plus Android check, one of Baran's two options; it is a rare exception to "a cleared trip never comes back" (2026-12-29). No new data flow | T-8, T-9, T-10 |
| 2026-12-30 | balmonderb | "it run about the problems with agents" | read as: fix these points with the agents. Push and replies wait until balmonderb has seen the diff | T-8, T-9, T-10 |

## Activity log
- 2026-12-23 manager: data inventory (read-only) shown to balmonderb before any change; plan approved with answers.
- 2026-12-23 manager: task created on branch `privacy-policy` from `4337b86` (track L); baseline checks PASS.
- 2026-12-23 requirements-analyst: requirements.md complete. Inventory confirmed with additions: feedback includes OS name and version; the Android widget keeps the last trip indefinitely; Share sends place names through the OS share sheet. Blocking question C-1.
- 2026-12-23 manager: G1 checked: ACs testable, scope clear. Waiting on C-1 and on approval from Baran and balmonderb.
- 2026-12-23 balmonderb: answered C-1 (disclose), accepted the defaults, approved the requirements. Manager pushed the branch and opened a draft PR asking Baran to approve G1.
- 2026-12-24 Baran: reviewed PR #10 (commented, not approved) with 3 findings.
- 2026-12-26 manager: checked the findings against the code, the installed packages and Google's documentation; all 3 accepted, with corrections (see Stakeholder feedback). Routed to the requirements-analyst.
- 2026-12-26 requirements-analyst: requirements.md revised (FR-2–FR-5, FR-13, FR-17–FR-19, AC-4, AC-7, AC-15–AC-17; new FR-20, AC-19, AC-20). Manager read the diff and checked it against the findings. No app code changed. G1 needs both stakeholders, including decisions 9 and 10.
- 2026-12-27 manager: requirements.md updated for the app version in service requests (difference 12, FR-3, FR-17, FR-20, new AC-21), checked against `http.ts`, `_layout.tsx` and the call sites on PR #11's branch at `1b14059`. No app code changed.
- 2026-12-27 manager: pushed `c0db289` and `106455d` at balmonderb's request, answered Baran's 3 findings on PR #10 and asked Baran to approve G1.
- 2026-12-27 balmonderb: approved the revised requirements and decisions 9 and 10. Manager updated the PR description. Not merged; waiting for Baran.
- 2026-12-27 Baran: second review of PR #10 (`c44d310`): the 3 earlier findings are fixed, 2 new ones. Not approved yet.
- 2026-12-27 manager: asked four agents to check the findings: mobile-architect (fix and side effects), code-reviewer (full data audit), qa-engineer (tests), docs-release-engineer (policy and store answers). All agree on fixing in code. The audit also found gaps nobody had reported (search while typing, link place names sent to Photon, retention, search history).
- 2026-12-27 requirements-analyst: requirements.md revised (differences 13 and 14, FR-21, FR-22, AC-22 to AC-29 new). Manager read the diff. No app code changed. FR-21 is implemented after PR #11 merges.
- 2026-12-27 balmonderb: agreed to all recommendations. Manager recorded the answers (FR-13, AC-9 updated), pushed, and answered Baran on PR #10.
- 2026-12-28 Baran: G1 approved.
- 2026-12-29 manager: two corrections made, `main` merged into this branch. G1 PASS. Next: design.
- 2026-12-29 mobile-architect: design.md complete, with five questions (P1 to P5). Manager read it and checked that every AC is covered. Waiting for both stakeholders.
- 2026-12-29 balmonderb: approved the design and P2 to P4. Manager corrected the outdated text, pushed, and asked Baran for G2.
- 2026-12-29 mobile-architect: design.md and requirements.md revised after Baran's review (24 FR, 9 NFR, 33 AC). Manager read the changes. A separate task for the extension privacy manifests still has to be opened.
- 2026-12-29 software-developer: T-1 done (request settings, `goo.gl/maps/` rule). Manager read the diff and reran the checks: lint, typecheck, 93 of 93 tests PASS. Not tried on a phone or in a browser yet.
- 2026-12-29 manager: Baran merged PR #10 with the design and T-1. The rest (T-2 to T-7) continues on `feature/privacy-policy-pages` from `main` (`67e5089`), with its own pull request. Baran was reminded of P4 on PR #10.
- 2026-12-29 manager: balmonderb asked to see the plan before any code.
- 2026-12-29 balmonderb: "yes, I approve the plan, start the clear history code". T-4 now comes before T-3, because its files need none of the new texts.
- 2026-12-29 software-developer: T-4 done, commit `b2a7549`. code-reviewer: APPROVE, 2 MINOR. The missing test was added and fails without the guard. The web finding (a second browser tab can write cleared trips back; older than this task, web is not a release target) goes to known-issues.md at stage 8.
- 2026-12-29 manager: T-4 on an iPhone 18 Pro simulator (iOS 27.2, `b2a7549`), installed over the version without the note. The recent trips stayed; a forecast from a recent trip filled the widget and saved the note; a language change on the forecast updated the widget; with the note removed, a `havatakip://result` link after a cold start filled the widget with the new trip. Clearing itself has only automatic tests until T-5 adds the button. Android, a real iPhone and the web version in a browser were not tried.
- 2026-12-29 manager: PR #16 (three languages) merged by balmonderb; `main` (`ea7f68f`) merged into this branch, 136 tests pass. T-3 and T-5 start.
- 2026-12-29 Baran, PR #12: P4 yes, the corrected services text is accepted for the policy pages. The services' terms were not checked again; a lawyer should read the full policy before the store release.
- 2026-12-29 software-developer: T-3 (`9af587d`), T-5 (`e18606e`) and the rework after review (`19d388e`). code-reviewer: APPROVE, 2 MINOR and 2 NIT, all fixed. T-2 starts.
- 2026-12-29 docs-release-engineer and software-developer: T-2 (`0ef979c`), T-6 and T-7 (`d195974`). The sentence about exact coordinates follows the code, not design.md; it is shown to both stakeholders in the pull request text.
- 2026-12-30 qa-engineer: 13 automatic criteria pass, 5 tests added. code-reviewer: APPROVE, 3 MINOR and 2 NIT, all fixed (`d6c4fea`), re-review APPROVE.
- 2026-12-30 manager, iPhone 18 Pro simulator (iOS 27.2). `e18606e` and `19d388e`: cancel, outside tap, clear, widget-only line, second Plan screen, language change on an old forecast, privacy link (404 until published), dark mode, largest text: pass. `d195974`: planning, cancel, outside tap, clear, place search after a clear, manifest reasons in the built app: pass. Clean install, search and planning: no service address in the cache, no cookies. Not tried: a real iPhone, Android, short links and feedback for AC-25.
- 2026-12-30 docs-release-engineer: stage 8 done. expo-doctor reports 8 packages behind the expected versions; this branch changes no package, so it needs its own task.
- 2026-12-30 balmonderb: "yes, push feature/privacy-policy-pages to GitHub as a backup", then "yes, open the PR and ask Baran to review it and we should decied program name and website with baran." The pull request asks Baran about both; neither is decided yet (P5).
- 2026-12-30 manager, same simulator, app code of `d195974`: after a clear and a restart the list stays empty; a full Google link fills the form; short Google and Apple links without a route give the right message; a route shared from Apple Maps fills both places. Afterwards there are no cookies and no cached answers; iOS keeps only the host name `maps.app.goo.gl` (HTTP/3 data). Labels and roles of the clear button, dialog and privacy link are right, and Apple's automatic accessibility audit reports nothing. Feedback was not sent: the build has no form address, and the app says so.
- 2026-12-30 balmonderb: "I dont want to voiceover in phone, we can forced this rules". Recorded as a waiver of the VoiceOver part of AC-13 and AC-33 on a real iPhone; no other reason was given. Remaining risk: spoken errors, and whether VoiceOver stays inside the clear dialog. The dialog uses the same `Modal` structure as the language menu, which passed with VoiceOver on a real iPhone on 2026-12-29. TalkBack on Android is not waived.
- 2026-12-30 manager: PR #17 review round started (workflow §6, small items inside the task). Baseline at `9847bb9`: lint, typecheck and 171 tests pass. GitHub shows no Pages site and no `github-pages` environment yet.
- 2026-12-30 software-developer and docs-release-engineer: T-8 and T-9 done, no deviations. Manager reviewed the diff and reran the checks: PASS, 178 tests.
- 2026-12-30 code-reviewer: APPROVE for `9847bb9..d1bbc7c`, 3 MINOR and 1 NIT, all fixed. Two texts go beyond Baran's wording and are shown to Baran: the services' own policies may give periods; the Turkish sentence about the app name and version is "Bu bilgi, kim olduğunuzu ya da hangi telefonu kullandığınızı göstermez."
- 2026-12-30 qa-engineer: T-10 done. Tests that draw the real Plan and Forecast screens cover all five of Baran's breaks; each break fails a test in a scratch copy. 194 tests pass. No device was used.
- 2026-12-30 code-reviewer: re-review of `4551232` APPROVE; 1 MINOR (airplane mode in an iPhone step) and 1 NIT (the test helper pressed disabled buttons), both fixed by the manager.
- 2026-12-30 docs-release-engineer: testing.md, KI-8, pull request text and a draft reply to Baran (release.md). Push, description update and reply wait for balmonderb.
- 2026-12-30 balmonderb: "chech it with agents". Three new agents checked `864c0e5`. Code review: APPROVE for the push; 1 MINOR (no test for the screen reader tap outside the dialog; test added, it fails when the tap confirms or is removed) and 1 NIT (fixed). Fact check of the policy, pull request text and reply: no errors. App run on web and an iPhone simulator: all checks pass, details in release.md.
- 2026-12-30 balmonderb: "Yes you can" (push, description, reply). Pushed up to `106b6c5`, updated the PR #17 description and posted the reply to Baran. Then balmonderb asked to tell Baran that the open decisions need a talk between the two of them; posted on PR #17.

## Remaining manual steps
- [ ] **Release blocker:** set the real contact email in place of `CONTACT_EMAIL_TBD` before submission to the App Store or Google Play
- [ ] **Release blocker:** set the publisher in place of `PUBLISHER_TBD` before submission to the App Store or Google Play
- [ ] Before merging: fill in both placeholders, or balmonderb and Baran agree that they may be public for now (Baran, PR #17)
- [ ] Set the Pages source to "GitHub Actions" and limit the `github-pages` environment to `main` (admin, before merging)
- [ ] Enter the App Privacy answers and the policy URL in App Store Connect
- [ ] Enter the Data safety answers and the policy URL in Google Play Console
- [ ] Testers with a build from before FR-21 uninstall and reinstall it (Android: clear storage first)
- [ ] iOS device checks (test-report.md)
- [ ] Android device checks (test-report.md)
- [x] Push branch and open pull request (draft PR #10, 2026-12-23); later pushes are still the stakeholder's decision
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
- **Gate failures:** none. Rework: one loop each for T-3/T-5 and for the pages and their tests, only MINOR and NIT findings.
- **Design against code:** the approved sentence about exact coordinates did not match the code. The writer noticed it only because the assignment was to check every statement against the code. For a public statement, check its wording against the code already at G2.
- **Review found what tests could not:** two incomplete statements in the policy, and three ways around the inventory test.
- **Late device checks:** nothing ran on Android or a real iPhone during the task, so the pull request starts with a long manual list.
- **PR #17 round:** the first replacement for "tanıtmaz" came from the manager and was not natural Turkish; the reviewer caught it. New policy wording needs a language check before it goes into an assignment.
