---
id: 2026-12-23-privacy-policy
title: Privacy policy for the App Store, with an in-app link and clear history
type: feature
track: L
stage: 2 requirements
status: waiting-stakeholder
branch: privacy-policy
base: main
requested_by: balmonderb
created: 2026-12-23
updated: 2026-12-27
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

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | requirements-analyst | revised 2026-12-26 after Baran's review and 2026-12-27 for the app version; approved by balmonderb, awaiting Baran's G1 approval | requirements.md |
| 3–4 Design and plan | mobile-architect | – | design.md |
| 5 Implementation | software-developer | – | implementation.md |
| 6 Testing | qa-engineer | – | test-report.md, checks.md |
| 7 Review | code-reviewer | – | review.md |
| 8 Documentation | docs-release-engineer | – | release.md |
| 9 Release readiness | docs-release-engineer, manager | – | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | waiting | requirements.md complete (20 FR, 9 NFR, 21 AC after the 2026-12-27 revision, all testable; manager verified feedback-button.tsx:42 and update.ts:15). C-1 answered and requirements approved by balmonderb (2026-12-23). Baran's review found 3 issues; requirements revised. balmonderb approved the revised version, with decisions 9 and 10 (2026-12-27). Waiting on Baran's approval (track L) | 2026-12-27 |
| G2 Design ready | – | needs approval from Baran and balmonderb (track L) | |
| G3 Implementation complete | – | | |
| G4 Automated checks pass | – | | |
| G5 Acceptance verified | – | | |
| G6 Review clear | – | | |
| G7 Docs updated | – | | |
| G8 Ready for review | – | | |

## File ownership
| Task | Files | Owner | Status |
| --- | --- | --- | --- |

## Decisions
| # | Decision | By | Date | Recorded in decisions.md? |
| --- | --- | --- | --- | --- |
| 1 | Public page: GitHub Pages from this repo; Turkish and English first, other app languages later | balmonderb | 2026-12-23 | at stage 8 |
| 2 | Contact: placeholder `CONTACT_EMAIL_TBD` plus the in-app feedback form; the real email is a release blocker | balmonderb | 2026-12-23 | no (task only) |
| 3 | Publisher: placeholder `PUBLISHER_TBD` until the app name and Apple Developer account are decided; a release blocker | balmonderb | 2026-12-23 | no (task only) |
| 4 | Clear history button is in scope of this task | balmonderb | 2026-12-23 | no (task only) |
| 5 | App Privacy: location = app functionality, not linked to identity, no tracking; feedback = user content, not linked, no tracking. To be confirmed against Apple's current rules at stage 3 | balmonderb | 2026-12-23 | at stage 8 |
| 7 | C-1: feedback's OS name and version are disclosed in the policy and App Privacy answers; the payload is unchanged | balmonderb | 2026-12-23 | at stage 8 (README "Geri bildirim") |
| 8 | Defaults accepted: clear button in the "recent" heading with a confirm that works on web; clearing empties the widget and keeps language and tutorial-seen; privacy link at most 2 taps from home; tr → Turkish page, other languages → English | balmonderb | 2026-12-23 | no (task only) |
| 9 | Backups: the policy says the data may be in the phone's OS backup; `allowBackup` stays at its default (no `app.json` change) | proposed by manager from Baran's options; confirmed by balmonderb 2026-12-27, Baran pending | 2026-12-26 | no (task only) |
| 10 | Google Play Data safety draft and Play Console steps are in scope | requested by Baran; confirmed by balmonderb 2026-12-27 | 2026-12-26 | at stage 8 |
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

## Remaining manual steps
- [ ] **Release blocker:** set the real contact email in place of `CONTACT_EMAIL_TBD` before submission to the App Store or Google Play
- [ ] **Release blocker:** set the publisher in place of `PUBLISHER_TBD` before submission to the App Store or Google Play
- [ ] Enable GitHub Pages for the repository (stakeholder, repository settings)
- [ ] Enter the App Privacy answers and the policy URL in App Store Connect
- [ ] Enter the Data safety answers and the policy URL in Google Play Console
- [ ] iOS device checks (test-report.md)
- [ ] Android device checks (test-report.md)
- [x] Push branch and open pull request (draft PR #10, 2026-12-23); later pushes are still the stakeholder's decision
- [ ] Merge into main (stakeholders, after device checks)

## Retrospective
Filled in at stage 9: gate failures and their causes, rework loops, misunderstandings, unnecessary agent calls, what to improve.
