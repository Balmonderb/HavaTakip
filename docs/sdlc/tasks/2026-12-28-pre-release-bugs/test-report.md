# Test report — 2026-12-28-pre-release-bugs
- Agent: qa-engineer · Stage: 6 Testing · Status: complete (Android emulator only)
- Inputs read: requirements.md, implementation.md, diffs `b38ffa4..823742b` and `823742b..a17e977`
- Date: 2026-12-29

## Verdict
**GO for the five fixes** on Android, on build `a17e977` (APK SHA-256 starts 0ac1da7c). No blocker or major defect found in them.

**Still NO-GO for a store release.** This task did not cover the known release blockers. The one seen in every result screenshot: the Android map is replaced by "set GOOGLE_MAPS_ANDROID_API_KEY". iOS was not built or run.

| Bug | Verdict (Android emulator) |
| --- | --- |
| 1 Late arrival | Fixed |
| 2 Impossible routes | Fixed |
| 3 Wrong place (province before city) | Fixed |
| 4 Widget error before first trip | Fixed |
| 5 Missing data and forecast notice | Notice, guide and widget texts: fixed. Missing data shown as good weather: not testable by hand (the live service sent complete data); covered by automated tests only |

## Acceptance criteria
Screenshots are in `projects/havatakip-release/docs/retest-shots/` (outside this repository). The build is named for each result.

| AC | Verify | Evidence (build) | Result |
| --- | --- | --- | --- |
| AC-1, AC-2 | auto | tests on a17e977 | PASS |
| AC-3 | manual-android | a17e977, Istanbul to Ankara. Arrive by tomorrow 10:45: offered an earlier departure, 05:30 (f07). After "Use this time", 💡 again: "No departure with better weather found that still arrives on time." (f08, f09). After changing the time by hand, the target is dropped (f10). Noon departure: "…within 3 hours." (f11) | PASS |
| AC-3 | manual-ios | none | MANUAL |
| AC-4 | auto | tests on a17e977 | PASS |
| AC-5 | manual-android | a17e977: New York to Ankara shows "No drivable road was found between these points." (f12, f13). Istanbul to Ankara plans (f02). A start in Tuz Gölü, 11 km from the nearest road, plans: 175 km (f14, f15) | PASS |
| AC-6, AC-7 | auto | tests on a17e977 | PASS |
| AC-8 | manual-android | a17e977: Manisa and İzmir in tr and en list the city first and the province as "Bölge"/"Region" (f16, f17, f23). The two city rows give Manisa to İzmir 42 km (f25). California in en stays first, marked as a region (f22) | PASS |
| AC-9 | auto or review | a17e977: two regions picked. No mark in the fields, title, share text or recent searches (f19 to f21) | PASS |
| AC-10 | manual-android | a17e977: widget added on a fresh install before the app was opened shows "HavaTakip / Plan a trip"; after a trip it shows the trip (f01, f04). 823742b: an old widget showing the error recovers after the update, without opening the app (r01 to r03) | PASS |
| AC-10 | manual-ios | none | MANUAL |
| AC-11, AC-12, AC-13 | auto | tests on a17e977 | PASS |
| AC-14 | manual-android | Result notice and widget in tr, en, es, fr, hi, zh at normal size: 823742b, unchanged code (r10, r12). Guide, all 7 steps at 720 x 1280, normal text, tr, en, fr, hi: a17e977 (g-norm-*). Guide step 6 in es and zh at normal size: 823742b only (r11) | PASS |
| AC-14 | manual-ios | none | MANUAL |
| AC-15 | auto | see Automated checks | PASS |

### Guide at largest text (a17e977, 720 x 1280, density 320, font scale 2.0; tr, en, fr, hi)
- All 7 steps can be read in full. Long steps scroll and show a scroll bar (g-big-*).
- After scrolling a step to its end, the next step starts at the top.
- Step counter, Skip, dots and buttons stay in place and visible. Text that is scrolled out ends right at the dots, with no gap.
- The overlap seen on 823742b (r13) is gone.

### TalkBack
**A new step is not announced.** English, TalkBack 17 on the emulator, focus on Next, Next pressed with the keyboard Enter key: 4 step changes on a17e977 and 3 on 823742b, nothing spoken in any of them (TalkBack verbose log, `tb*` screenshots). Opening the guide is read, and a step's text is read when focus moves to it. A double-tap gesture could not be simulated, so check this once on a real phone.

### Regression
a17e977: one trip from form to share sheet in light (f02, f03) and dark (f05, f06) mode. Nothing wrong seen.

## Tests added
None. No file in `tests/` was changed.

## Bugs found
No [BLOCKER] or [MAJOR] in the scope of this task.

- [MINOR] Guide and TalkBack: a new step is not announced (see above). Expected: the new step is spoken. Every time. `src/components/tutorial.tsx`; `accessibilityLiveRegion` sits on a wrapper view. The same line is in b38ffa4, which was not run, so it is probably not new (guess).
- [MINOR] Guide, French, last step at font scale 2.0 and 720 x 1280: the button reads "Commen / cer", broken inside the word (g-big-fr-7). `src/components/button.tsx` or a shorter string.
- [MINOR] Language menu at 720 x 1280 and font scale 2.0: names wrap and the last one is drawn outside the menu box. It can still be picked. Seen on 823742b, code unchanged (r16).
- [MINOR] Places given as coordinates: title and recent search show only the two latitudes, for example "38.7500 → 39.9334". Every time. `tripTitle` in `src/lib/trip-text.ts` and `src/app/index.tsx:225` split the name at the comma. Present before this task.
- [NIT] Guide at largest text: no space between the scroll area and the dots.

## Automated checks
Run on a copy of `a17e977` outside the repository.

| Check | Result |
| --- | --- |
| `npm run lint` | pass |
| `npm run typecheck` | pass (with the generated `expo-env.d.ts` added to the copy) |
| `npm test` | 107 of 108 pass. The failure is `path-guard`, caused by the copy lying in the temp folder |
| `node --test tests/sdlc-tooling.test.ts` in the repository | 10 of 10 pass |

## Manual verification checklist

### iOS (real iPhone; needs a cloud or macOS build, Apple account). Owner: the user
- [ ] AC-3: arrive by a time where leaving later is better. No late offer; after "Use this time", 💡 still respects the arrival time.
- [ ] AC-5: share a New York to Ankara route. Note what Apple routing says; it is not the service tested here.
- [ ] AC-8, AC-9: Manisa and İzmir in tr and en. City first; no region mark in title, recent or share text.
- [ ] AC-10: add the widget on a fresh install before opening the app, then plan a trip.
- [ ] AC-14: notice, guide and widget in the six languages; light and dark.
- [ ] Guide at the largest text size: every step can be scrolled to its end, the next one starts at the top.
- [ ] Guide: swipe down still closes it, both on a short step and while a long step's text scrolls (from the top of the text).
- [ ] VoiceOver announces each new step. `accessibilityLiveRegion` is an Android-only property, so expect this to fail.
- [ ] Share a route from Apple Maps and Google Maps into the app.

### Android (real phone). Owner: the user
- [ ] TalkBack: double-tap Next in the guide. Is the new step announced?
- [ ] Guide at the largest text and display size.
- [ ] Widget on a fresh install, then after a trip.
- [ ] Arrive-by suggestion and "Use this time".
- [ ] Share a route from Google Maps into the app.
- [ ] After a map key is set: the map itself.

### Web
Not part of this task.

## Coverage gaps
- No iOS build or test. No real Android phone.
- Missing weather values could not be produced on the device (AC-11 to AC-13 are unit tests only).
- The arrival target surviving after the applied time has passed was not reproduced by hand (no clock change); unit tests only.
- es and zh guides were not rerun on a17e977, and no guide was tried at large text in es or zh.
- Offline, slow network, refused permissions and a killed app were not retested.

## Assumptions, risks and open questions
- Blocking for release, not for this task: the Android map key, and the other items of the readiness list.
- Non-blocking: should the TalkBack finding be fixed before release? Recommended: yes, it is small (for example announce the step when it changes), and it would cover VoiceOver too.

## Knowledge updates proposed
`known-issues.md`: the four MINOR items above.

## Handoff notes
The emulator was started read-only and is stopped; display, font and TalkBack settings were reset first. Git was only read; this report is the only file written in the repository.
