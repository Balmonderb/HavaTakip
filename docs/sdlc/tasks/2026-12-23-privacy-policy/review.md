# Review — 2026-12-23-privacy-policy
- Agent: code-reviewer · Stage: 7 Review (T-4, T-3 and T-5) · Status: complete for these tasks
- Inputs read: task.md (header), design.md (section 4, PR #12/#14, Platform Impact, plan), requirements.md (FR-13 to FR-16, AC-7 to AC-10, AC-27, AC-30), implementation.md, commit `b2a7549`, the changed files in full, `src/app/index.tsx`, `src/lib/{history,widget-data}.ts`, installed source of expo-widgets 58.0.33 and async-storage 2.2.0
- Date: 2026-12-29

# T-4: clear history, logic only (`b2a7549`)

## Summary
The recent trips and the "widget may hold a trip" note become two shared stores, each with a clear function, and the forecast screen writes the widget through the second one. On iOS and Android I found no way in this code for a cleared trip to come back; the device check for a redelivered Android link is still open. Safe to continue with T-5. One gap remains on web with two tabs, and one guard has no test.

## Verdict
APPROVE (no BLOCKER or MAJOR; 2 MINOR)

## Blockers
None

## Detailed Findings

**[MINOR] src/hooks/use-recent-trips.ts:47 - On web, a second tab writes cleared trips back**
Problem: the shared list is shared within one JavaScript runtime. Two browser tabs each have their own list but the same storage. Clear in tab 1, then plan a trip in tab 2: `remember` adds to tab 2's old list and saves it. Reproduced in a scratch copy with two module copies on one fake storage: after the clear, storage held `C, A, B`. The old per-screen hook had the same gap, and web is not a release target, but FR-13 and the policy text promise deletion. iOS and Android have one runtime, so they are not affected.
Fix: either record it in `docs/knowledge/known-issues.md` as an accepted web limitation, or let other tabs follow the storage. The browser sends `storage` only to the *other* tabs. A small web-only listener would do; keep it behind a capability check, because React Native has a `window` without DOM events. Verify in a browser that the event key equals `recent-trips`.

**[MINOR] src/hooks/use-recent-trips.ts:62 - The `mine === changes` guard has no test**
Problem: replacing the condition with `true` leaves all 23 T-4 tests green. The guard matters: without it, a failed clear followed by a new trip puts the old list back on screen while storage holds only the new trip, and the next `remember` saves the old trips again. The current code is right (scratch run: list and storage both `C`).
Fix: add this test to `tests/use-recent-trips.test.ts`.

```suggestion
test('silme basarisiz olurken eklenen arama eski listeyle ezilmez', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const screen = await (await freshHook())();
  fail('removeItem');
  await act(async () => {
    const clearing = screen.last().clear();
    screen.last().remember(C);
    assert.equal(await clearing, false);
  });
  assert.deepEqual(names(screen.last().recent), ['C']);
  assert.deepEqual(saved(), ['C']);
});
```

## What was checked

**Races**
- Clear against remember: calls reach storage in call order. On iOS async-storage uses one serial queue, on Android a `SerialExecutor`.
- Clear against first load: the change counter drops the late result.
- Two clears that both fail: the list comes back from storage (scratch run: `A, B`, both `false`).
- Clear against widget write: the count is compared before the note is saved and again right before the write. No `await` lies between the second comparison and the native call, and a later clear is queued behind it.
- Native side: both platforms store the widget data synchronously inside the call (Android with `commit = true`) and redraw afterwards. Android redraws run one at a time behind a mutex. By reading, emptying and filling in quick succession ends with the newest data.

**Can a cleared trip come back?** An open forecast keeps its old count, so a language change cannot rewrite it. A retry or a new plan takes a new count, and `submit` uses `router.push`, so planning the same trip again fills the widget. Not decided by this code: Android may deliver an old link again after the app is removed from memory. The design already lists this as a device check.

**First start after an update:** without a note, the widget is emptied once, before any fill. Until T-5 this happens at the first forecast, not on the Plan screen. The recent trips key and format are unchanged.

**React:** both snapshots are stable between changes, and lists are replaced, not mutated. `widgetClears()` is read in an effect, not during render. The widget effect lists all its dependencies. Both hooks compile with React Compiler in the tests.

**Platforms:** Expo Go never loads the widget module; web has its own file. Both save `'1'` and then `'0'` for each forecast, which is harmless.

**Tests:** I repeated four of the changes from implementation.md or close variants (first check, second check, late-load guard, `remember` without the counter) and added two. Five of the six made tests fail; the sixth is the second finding. The tests cannot show that `result.tsx` passes the right count; I checked that by reading. `update.ts` is tested with fake native modules only.

**Deviations**

| Deviation | Result |
| --- | --- |
| 1. A failed write keeps `'1'` if the widget may already hold a trip | Sound, and safer than the design: `'0'` would hide the button while an old trip is visible |
| 2. A failed delete with an empty list reads storage again | Sound; it also covers two failed clears |
| 3. A failed first read is tried again by the next screen | Sound; same as before |
| 4. T-4 before T-3 | Sound; T-4 adds no user-visible text. I did not check the approval record |

**Compliance:** AC-7 and AC-30 are covered by automatic tests. FR-15 and FR-16 are met in the logic. FR-13 and FR-14 need T-5. Only the files planned for T-4 and implementation.md changed. Nothing unrequested was added.

**Checks run in this session on `b2a7549`:** `npm run lint` no problems; `npm run typecheck` no errors; `npm test` `ℹ pass 134`, `ℹ fail 0`. No simulator, device, browser or build was used.

## Security Review
- Stored data: the new key `widget-trip` holds only `'0'` or `'1'`. `recent-trips` is still validated by `parseRecent`.
- Logs: the new warnings contain the error object, no trip data added by the app.
- No new network call, dependency, permission, key, link or `app.json` change.
- Deletion: failures are returned as `false`, so T-5 can show them. The web gap is the first finding.

## Assumptions
None.

## Risks and open questions
- **non-blocking:** accept the two-tab gap on web, or fix it?
- **non-blocking:** the three extra device checks in design.md "Platform Impact" are MANUAL and not run.

## Knowledge updates proposed
- `docs/knowledge/known-issues.md`: the two-tab gap on web, if it is accepted.

## Handoff notes
- T-5 must run both clear functions even if the first fails, and show the error if either returns `false`.
- If a new trip is planned while a failing clear is still running, `clear` returns `false` although the old trips are already overwritten. The error is then overcautious, not wrong in a harmful way.

# T-3 and T-5: texts, dialog, clear button and privacy link (`9af587d`, `e18606e`)
- Inputs read: design.md, requirements.md (FR-10 to FR-16, FR-24 and their criteria), implementation.md, D-012, `git diff 57507ca..e18606e`, both history hooks, `app-header.tsx`, `place-input.tsx`, installed source of react-native 0.88.2 (Modal, Android accessibility), react-native-web and expo-web-browser
- Date: 2026-12-29

## Summary
Adds the texts, a confirmation dialog, the "Clear history" button, the privacy link and the search note to the Plan screen. Both clear functions always run, and a failure of either is shown. Safe to continue; the native dialog still needs the device checks in implementation.md.

## Verdict
APPROVE (no BLOCKER or MAJOR; 2 MINOR, 2 NIT)

## Blockers
None

## Detailed Findings

**[MINOR] src/app/index.tsx:239 and src/components/privacy-link.tsx:42 - Screen readers are not told about the error**
Problem: both errors rely on `accessibilityRole="alert"`. In React Native 0.88.2 on Android this only adds a role description (`ReactAccessibilityDelegate.kt:678`); it sets no live region. I found no announcement for it on iOS either. A VoiceOver or TalkBack user who confirms a clear that fails may believe the history is gone. implementation.md names this risk for iOS only. Older errors on this screen have the same gap; they are outside this change.
Fix: use the pattern of `suggest-button.tsx:82,95` for both errors: `accessibilityLiveRegion="polite"` for Android, `announceForAccessibility` on iOS.
Verify on an iPhone: the announcement may be cut off by the focus change when the dialog closes. If so, announce after the dialog has closed.

```suggestion
<ClearHistory
  onDone={(cleared) => {
    setClearFailed(!cleared);
    // Android'de canli bolge okur; iOS'ta ayrica duyurulur.
    if (!cleared && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t.errors.clearHistory);
  }}
/>
```

**[MINOR] src/components/clear-history.tsx:22 - "Both run, either failure counts" has no test**
Problem: this is the central promise of the button, but it sits inside a component, and the project has no component tests. A later `(await clearWidgetTrip()) && (await clear())` would skip the list after a widget error, and all tests would stay green.
Fix: move the two calls into a small function under `src/hooks/` (for example `clearHistory()`) and test it with `fake-async-storage.ts`: widget fails, list still deleted, result `false`; delete fails, widget still emptied, result `false`; both work, `true`. `clear` must be exported for this.

**[NIT] src/app/index.tsx:230 - The widget line can be untrue after a failed clear**
Problem: if the widget is emptied but the note cannot be saved, `empty()` returns `false` and leaves `onWidget` as it was. If it was `true` and the list is empty, the screen says "The last trip is saved for the widget" although the widget is empty. Deviation 1 describes only the case where it was `false`. The error below the line is still right.
Fix: show the line only while `!clearFailed`; the error and the button are enough then.

**[NIT] src/components/privacy-link.tsx:41 - The error can be partly covered**
Problem: the link is the last item, so the error appears below the visible part of the content. By calculation from the styles, not measured: with the screen scrolled to the end, a second line of the error reaches the height of the floating buttons until the user scrolls.
Fix: render the error above the link.

## What was checked

| Topic | Result |
| --- | --- |
| Clearing | Neither function throws. The widget goes first, then the list, whatever the first returned. `onDone` belongs to the screen, so the error survives when the button is removed. If only one part fails, the button stays for another try |
| Dialog removed while closing, iOS | By source, no blocked touches: `visible={false}` starts the dismissal and marks the modal as not presented; removing the view afterwards does not cancel it (`RCTModalHostViewComponentView.mm`). If the view is removed while still visible, it dismisses too. MANUAL check stays |
| The same on Android and web | Android stops rendering the modal at once. On web, the closing layer ignores touches |
| Double taps | A second confirm only repeats a harmless clear. A second tap on the link on iOS returns `locked`, without an error |
| D-012 | `key={scale}` on Android only, `onShow={useModalStatusBar()}`, all text through `ThemedText`. The backdrop is a sibling, with label and `onAccessibilityTap` |
| Large text, small screens | The box shrinks to the safe area and scrolls, with both buttons inside. The clear button wraps below the heading. By reading; the developer tested the dialog on web |
| Reading order | The backdrop comes first and reads "Cancel", as the design says. Activating it is safe. MANUAL: first focus, and focus after closing, because the button that opened the dialog may be gone |
| Colors | `theme.error` with `theme.background` text is readable in both themes |
| Privacy link | Phones: opens over the app; a missing Android browser is caught. Web: new tab with `noopener`, called directly in the tap. A blocked popup is not reported by the browser call, so no error appears there |
| Layout | With recent trips, the heading row grows from one text line to at least 48. The note adds one or more lines above the main button. Nothing else moves |

**Texts (Turkish, English, Spanish):** natural, consistent with the existing form of address, and the same in meaning. True for the code: Photon receives the text while typing (from 3 characters, after a short pause); a clear deletes the recent trips and any widget trip, and the app cannot undo it. The only untrue case is the first NIT. The Spanish link says that the page is in English.

**Deviations**

| Deviation | Result |
| --- | --- |
| 1. Button and error stay without a heading | Sound; without it the user could not try again. See the first NIT |
| 2. `testID` on `Button` | Sound; no effect for users |
| 3. Dialog title in body size | Sound; it is bold and still a header |
| 4. Layout view between backdrop and box | Sound; `box-none` lets outside taps reach the backdrop, and the box is not its child |

**Compliance:** AC-5 and AC-6 are covered by tests. FR-10 to FR-14 and FR-24 are implemented. AC-8 to AC-13 and AC-33 are MANUAL and open; AC-11 also needs the published pages (T-2). The changed files match the plan. Nothing unrequested was added.

**Checks run in this session on `e18606e`:** `npm run lint` no problems; `npm run typecheck` no errors; `npm test` `ℹ pass 141`, `ℹ fail 0`. No simulator, device, browser or build was used.

## Security Review
- The link address is a constant plus `tr` or `en`; no user input reaches it. HTTPS only.
- No new dependency, permission, key or `app.json` change. `expo-web-browser` was already in package.json.
- The new log line contains only the error object.
- Nothing is sent when history is cleared. Opening the link contacts GitHub Pages, only on a tap.

## Assumptions
None.

## Risks and open questions
- **non-blocking:** the link gives a 404 until T-2 is published (known).
- T-4 findings: the missing test was added in `1efd8cb` (resolved). The two-tab gap on web goes to known-issues.md at stage 8 (task.md); not written yet.

## Knowledge updates proposed
- `docs/knowledge/testing.md`: on Android and iOS, `accessibilityRole="alert"` alone is not enough to have an error read out; use the pattern in `suggest-button.tsx`.

## Handoff notes
- Device checks that matter most: touches after confirming on iOS, a failed clear with VoiceOver and TalkBack, the dialog at the largest text size.

# Re-review of the T-3/T-5 rework (`19d388e`)
- Scope: the four findings above and `git diff e18606e..19d388e -- src tests`
- Date: 2026-12-29

## Verdict
APPROVE (no BLOCKER or MAJOR). Three findings are resolved. The first is resolved on iOS by reading, but not on Android: 1 MINOR stays open.

| Finding | Result |
| --- | --- |
| 1. Errors not announced | **Partly resolved.** iOS announces both errors. Android: see below |
| 2. "Both run" untested | Resolved. `useClearHistory()` has three tests: order, widget fails, list fails |
| 3. Untrue widget line | Resolved while the app runs; limit accepted, see below |
| 4. Link error covered | Resolved; the error is above the link |

**[MINOR] src/app/index.tsx:245 and src/components/privacy-link.tsx:36 - On Android the live region is probably removed**
Problem: the new wrapper `View` has only `accessibilityLiveRegion`. React Native does not create a native view for a `View` that only affects layout, and a live region is not in its list of reasons to keep one (`ViewShadowNode.cpp:44-69`, Android's `HostPlatformViewTraitsInitializer.h`). The setting is then lost and TalkBack is not told about the error. In `suggest-button.tsx` the same pattern works on a view that also has a background color, which keeps it. Found in source, not tried on a device.
Fix: keep the view with `collapsable={false}`, in both places.

```suggestion
<View accessibilityLiveRegion="polite" collapsable={false}>
```

Verify with TalkBack: a failed clear and a failed link are read out. implementation.md says "TalkBack reads both errors"; that is not shown yet.

## Regressions checked
- **`emptied`:** set only after the widget was really emptied and the note failed. Kept when a later clear fails, because nothing was written in between. Reset by a successful clear or a trip written to the widget. If writing a new trip fails, it stays, which is right: the widget is still empty.
- **Rest of `use-widget-trip.ts`:** queue, clear count, order of note and widget, and return values are unchanged. Each snapshot is a plain boolean, so no render loop.
- **Old error removed first:** if only that error kept the section on screen, the section and its dialog go in the same step. By the iOS source, the dialog is still dismissed; the clear goes on and a new failure is shown. Include this case in the touch check on iOS.

## The reported limit
Acceptable. After a full restart, the line can be untrue only if the widget was emptied and saving the note had failed (or in the two similar cases in implementation.md). It errs on the safe side: it says that data may remain, never that data is gone. The button is there, and a successful clear removes the line. No change to code or text is needed.

## Checks run in this session on `19d388e`
`npm run lint` no problems; `npm run typecheck` no errors; `npm test` `ℹ pass 146`, `ℹ fail 0`. No simulator, device, browser or build.

## Security Review
No security-relevant change: no new data, network call, link, key or dependency.

## Knowledge updates proposed
- `docs/knowledge/testing.md`: on Android, a `View` with only `accessibilityLiveRegion` needs `collapsable={false}`.

# Whole branch (`ea7f68f..d195974`): policy pages, workflow, manifest entry and tests
- Agent: code-reviewer · Stage: 7 Review · Status: complete
- Inputs read: task.md, requirements.md, design.md, implementation.md, the earlier rounds above; both pages, `pages.yml`, `app.json`, `app.config.js`, the three test files; `src/lib/`, the hooks and components that send, store or share data, `AppleRoutingModule.swift`; installed source of expo (fetch), expo-sharing, expo-widgets, async-storage and react-native-maps; the pages of Google (Maps SDK disclosure), Open-Meteo, FOSSGIS and OSRM that the policy relies on
- Date: 2026-12-30

## Summary
Adds the two policy pages, the workflow that publishes them, one privacy manifest entry, and tests that tie the pages to the code. I found no false statement in the pages, and the Turkish and English pages say the same. Two statements are incomplete, and the inventory test has gaps. Safe to merge after the known steps (dates, repository settings); fix the two texts before publishing, because they are part of a public legal statement.

## Verdict
APPROVE (no BLOCKER or MAJOR; 3 MINOR, 2 NIT)

## Blockers
None

## Detailed Findings

**[MINOR] docs/site/privacy/en/index.html:42,90 and tr/index.html:42,90 - The weather service also gets the start and destination**
Problem: the pages say that "points along your route" go to Open-Meteo. `sampleTimeline` (`src/lib/geo.ts`) always includes the first and last point of the route, so the start and destination (often a home address, to about 11 meters) are sent too. Open-Meteo keeps coordinates in logs for 90 days. A reader can take the present text to mean only points in between.
Fix: say it in both places, in both languages.

```suggestion
<dd>Points along your route, including its start and end, rounded to about 11 meters, and the dates of the forecast.</dd>
<dd>Başlangıcı ve sonu dahil yol üzerindeki noktalar (yaklaşık 11 metreye yuvarlanmış) ve tahminin tarihleri.</dd>
```

**[MINOR] docs/site/privacy/en/index.html:195 and tr/index.html:195 - Deletion does not mention old iPhone backups**
Problem: the paragraph says only for Android that a cleared trip can stay in a backup. Line 184 says that an iPhone backup may include the widget's last trip, so the same is true there. An iPhone user who clears the history is not told this. FR-5 names only Android, so this gap comes from the requirements.
Fix: add one sentence in each language.

```suggestion
On iPhone, an older backup may still contain the widget’s last trip.
iPhone’da eski bir yedekte widget’taki son yolculuk kalmış olabilir.
```

**[MINOR] tests/data-inventory.test.ts:122,286 - Three changes that make the policy false pass the test**
Problem: I made each change in a scratch copy; all 21 tests of the three files stayed green.
1. `handle-share.tsx` uses `getResolvedSharedPayloadsAsync` instead of `getSharedPayloads`. That expo-sharing function requests every shared address itself (`ResolveUrlContentDetails.swift`, `ResolvingShareIntentDataParser.kt`), outside `http.ts` and for any site. "Only short Maps links are opened" and the cookie statement would be false. This is a likely edit, because the names are so close.
2. `ios.infoPlist.RCTAsyncStorageExcludeFromBackup: false` in `app.json`. The trips and settings would then be in iPhone backups, which line 184 denies.
3. A host without its scheme in the same text, such as `'//example.com/x'`.

Fix: add `getResolvedSharedPayloadsAsync` and `useIncomingShare` to `NETWORK`; assert in the settings test that `RCTAsyncStorageExcludeFromBackup` is not set; let `hostsIn` also match `//host`.

**[NIT] docs/site/privacy/tr/index.html:175 - Ungrammatical Turkish**
Problem: "yolculuk olup olmayabileceğine dair" mixes two forms. The meaning is still clear.
Fix: "Widget’ta yolculuk bulunabileceğini gösteren bir not." Change `STORAGE_KEYS` in `tests/data-inventory.test.ts` with it.

**[NIT] tests/data-inventory.test.ts:100 - A harmless text can fail as a "server"**
Problem: any lower-case text with a dot, such as `'trip.title'`, counts as a host. The message then asks for changes to the policy and the store answers. `NOT_HOSTS` is the way out, but the message does not name it.
Fix: mention `NOT_HOSTS` in the message of this check.

## Policy claims checked against the code

| Claim | Result |
| --- | --- |
| Photon: text and language, from 3 characters, after a pause; names from links | True (`place-input.tsx`, `places.ts`, `locate` in `index.tsx`) |
| Apple, Google Routes: fields, moments, order | True (`routing.ts`, `AppleRoutingModule.swift`, `use-route-duration.ts`, `suggest-button.tsx`). Only Google gets the ferry choice |
| OSRM: coordinates only; run by FOSSGIS; logs requests | True. The OSRM project's wiki names FOSSGIS as sponsor of `router.project-osrm.org`, and that name points to FOSSGIS's server. The log statement is on the linked page |
| Open-Meteo: rounded points, dates, 90 days | True, but incomplete: first finding |
| Google Maps SDK on Android | Matches Google's page as I read it through a summarizing tool. Google's buttons on the map: on by default, not turned off |
| No location read | True. react-native-maps contains location code, but the app sets no `showsUserLocation` and requests no permission |
| Short links | True. Only the three hosts, `goo.gl` only under `/maps/`; `http` links are changed to `https` |
| Feedback: message, type, app version, system name and version, date | True (`feedback-button.tsx`, `feedback.ts`) |
| Sharing: names, times, distances, weather | True (`shareMessage`) |
| App name and version, no cookies, "ask not to keep a copy" | Matches `http.ts`. Effect on devices: AC-25, MANUAL |
| Stored data, including the widget and its note | Complete. expo-widgets otherwise stores only the layout |
| Shared text on iPhone until read | True (`handle-share.tsx`, `SharingModule.swift`) |
| Backups | True by source: AsyncStorage excludes itself on iOS, `allowBackup` keeps its default on Android. The iPhone deletion text is the second finding |
| Clear history, uninstalling, web address | True. The page uses the button's real name |
| Feedback kept 12 months, who reads it | Matches decision 12. A promise by people; no code enforces it |

**Data sent but not named in the pages:** none found, apart from the first finding. No analytics, crash, update or notification package is among the dependencies.

**Turkish against English:** compared sentence by sentence; same content, same links. The three approved services paragraphs (P4) are in the English page word for word, and the Turkish says the same.

**Requirements:** FR-2 to FR-9 and FR-22 are present in both. Neither page says "never leaves the device", promises how services protect data, or denies a contract with all services. AC-4, AC-20, AC-21 and AC-29: pass, with the first two findings as improvements.

**External links:** all eight distinct service links I requested answered 200.

## Workflow
- The three SHAs equal their release tags (GitHub API). `upload-pages-artifact` pins its inner action too.
- No default permissions; the job has only `contents: read`, `pages: write`, `id-token: write`. Checkout keeps no credentials. No user input or secret is used.
- Triggers: pushes to `main` that touch `docs/site/`, and manual start; the `if` skips other branches.
- Published: three files, `tr/index.html`, `en/index.html`, `style.css`. Nothing else is in `docs/site`.
- Pages is still off, and I saw no `github-pages` environment. AC-32 therefore passes for the file only; the environment rule is open.

## Manifest entry and integration
- `app.json`: only the `1C8F.1` entry; no permission, no `allowBackup` (AC-15). The test uses Expo's own merge function. The result in a real iOS build is MANUAL.
- `bc532e7`: `collapsable={false}` is in both places. The open finding of the last round is resolved by source; TalkBack stays MANUAL.
- App and pages fit together: address, button name and languages match, and tests hold them together.
- No new dependency and nothing unrequested.

## Tests
- `privacy-policy.test.ts` does what its names say. It fails if only one page changes structure, even for an `<em>`. That is a fair price for keeping the pages in step. New dates or contact details in both pages pass.
- Accepting real values or placeholders is a reported deviation from the design. Only the checklist in `release.md` then stops a release with placeholders.
- `data-inventory.test.ts` confirms its stated limit: extra text added to the feedback message passes.

**Checks run in this session**
- `npm test` in a clean copy of `d195974`: `ℹ pass 165`, `ℹ fail 0`.
- `npm run typecheck` and `npm run lint` in the worktree: no errors, no problems. QA's test changes were present there.
- No simulator, device, browser or build was used, and the workflow was not run.

## Security Review
- Secrets: none in the diff; the workflow uses none.
- Workflow: see above; it cannot write to the repository.
- Pages: no script, form or file from another site.
- Dependencies, permissions, deep links: unchanged. No new data is collected or logged.
- New contact: GitHub Pages, only on a tap; disclosed in the pages.

## Assumptions
- The Turkish and English pages have equal weight; neither says which one prevails.

## Risks and open questions
- **non-blocking:** Apple and Google give publishers crash and usage data from users who agreed to this on their phone. "No analytics or crash reporting of our own" is still true. Ask the lawyer whether the page should mention it.
- **non-blocking:** encryption by Google's map software is unconfirmed. The page rightly limits HTTPS to the app's own requests.

## Knowledge updates proposed
- `docs/knowledge/known-issues.md` or `testing.md`: do not use expo-sharing's resolved payloads; they request every shared address outside `http.ts`.

## Handoff notes
- Before the merge: set the dates in both pages; an admin turns Pages on with "GitHub Actions" and checks that `github-pages` allows only `main`.
- The text findings go to docs-release-engineer, the test findings to software-developer. The Turkish grammar fix touches a page and a test, so do both in one commit.
- task.md is out of date on P4: the G2 row and the P4 row say that Baran's answer is open, while the activity log records his yes on 2026-12-29.

# Re-review of the whole-branch rework (`d6c4fea`)
- Agent: code-reviewer · Stage: 7 Review · Status: complete
- Scope: the five findings above in `git diff 1734902 d6c4fea`, and `tests/widget-writes.test.ts` from `1734902`
- Date: 2026-12-30

## Verdict
APPROVE. All five findings are resolved; nothing new to fix.

| Finding | Result |
| --- | --- |
| Weather service also gets start and destination | Resolved in both places and both languages |
| Old iPhone backups | Resolved in both pages and in FR-5. The next sentence, how to delete backups, fits iPhone too |
| Changes the inventory test missed | Resolved. I repeated my three changes in a scratch copy; each now fails the test. `useIncomingShare` is on the list too, not tried |
| Turkish widget note | Resolved in page and test. The sentence is correct |
| Harmless text taken for a server | Resolved as suggested: `'trip.title'` still fails, and the message now names `NOT_HOSTS` |

**Changed sentences:** true for the code, natural, and the same in Turkish and English.

**New host pattern,** tried with 26 texts:
- Found: `//host` at the start of a text and after a space, quote, `(` or `=`, also when the scheme is a separate text. Addresses with a scheme are found as before.
- Correctly ignored: `a // b`, `a//b.c`, `24//7`, `and/or`, `path//file.ts`.
- Remaining limits, no change needed: it misses `//host` directly after `,` or `>`, and it flags a text that starts with `//` (such as `// note`) or has a dotted number after it (`1 //2.5 km`). None occurs in the code today, and the message explains the way out.

**`tests/widget-writes.test.ts`:** sound. It checks from the code that only `use-widget-trip.ts` writes to the widget, and that the forecast screen reads the clear count before planning. This closes a gap named in the T-4 round. Three changes to `result.tsx` made it fail: count read after planning, count read again when writing, direct write. It depends on the function names, so a rename needs an edit there.

**Checks run in this session:** `npm test` in a clean copy of `d6c4fea`: `ℹ pass 171`, `ℹ fail 0`. Lint and typecheck were not run again; implementation.md reports both as PASS. No device, browser or build.

## Security Review
No security-relevant change: page texts and tests only.

## Handoff notes
The steps before the merge are unchanged: dates in both pages, Pages settings by an admin.

# PR #17 review round (2026-12-30)
- Agent: code-reviewer · Stage: 7 Code review · Status: complete
- Scope: `9847bb9..d1bbc7c` (T-8, T-9). QA's uncommitted test files (T-10) were not reviewed
- Inputs read: task.md, requirements.md, implementation.md, release.md, design.md (retention parts), Baran's review and line comments on GitHub
- Date: 2026-12-30

## Summary
A failed read of the recent trips no longer hides "Clear history", and the policy now covers retention and deletion at the services. I found no error in the code. The open points are two sentences in the policy, one missing line in the release checklist, and one code comment.

## Verdict
APPROVE for this range (no BLOCKER or MAJOR). This is not a yes to merging: Baran's steps before the merge are still open.

## Blockers
None

## Detailed Findings

**[MINOR] docs/site/privacy/{tr,en}/index.html:197 - "We do not know how long" next to a linked policy that gives a period**
Problem: the page says that we do not know how long the services other than Open-Meteo keep what they receive. The komoot policy that the page links says: "Your IP address is only saved for a period of 90 days." It does not mention Photon, so the sentence is defensible for searches. Still, a reader or store reviewer who follows the link finds a period we say we do not know. Nobody has read all the linked policies yet (open in release.md).
Fix: add a half sentence on both pages. AC-35 still holds. This extends Baran's proposed text, so show it to him.

```suggestion
Apart from feedback, we do not know exactly how long the other services keep what they receive; their privacy policies may give periods.
Geri bildirim dışında, diğer servislerin aldığı verileri tam olarak ne kadar süre sakladığını bilmiyoruz; gizlilik politikalarında süreler yazıyor olabilir.
```

**[MINOR] docs/site/privacy/tr/index.html:40 - The replacement for "tanıtmaz" is not natural Turkish**
Problem: in "Bu bilgiyle siz ya da telefonunuz belirlenemez", the verb does not agree with "siz". It also says "cannot be identified", while the English page says "does not identify you". The new sentence differs from Baran's proposal, and task.md does not say so.
Fix: use a sentence with "bu bilgi" as the subject, or Baran's own wording.

```suggestion
Bu bilgi, kim olduğunuzu ya da hangi telefonu kullandığınızı göstermez.
```

**[MINOR] docs/sdlc/tasks/2026-12-23-privacy-policy/release.md:214 - Baran's point about publishing the placeholders is not recorded**
Problem: Baran asks, before the merge, to fill in `PUBLISHER_TBD` and `CONTACT_EMAIL_TBD` or to agree that they may be public for now. The checklist names them only under "Before the stores", and the feedback row in task.md leaves the point out. Someone who follows "Before the merge" publishes them without that agreement.
Fix: add under "Before the merge": "Fill in both placeholders, or balmonderb and Baran agree that they may be public for now". Add the same to the steps in task.md.

**[NIT] src/hooks/use-recent-trips.ts:32 - The comment misses the retry on the same screen**
Problem: the comment says that the next screen tries again. In fact the same screen does so at once: `unread` shows `ClearHistory`, which uses the same hook and starts a second read. This is useful and cannot loop (see below), but a later change could remove it unnoticed.
Fix: `// yeni bir abone (sonraki ekran ya da beliren silme dugmesi) yeniden dener`

## What was checked

**Store, `use-recent-trips.ts`**
- I ran 4,000 random sequences of up to 4 screens, new trips, clears and storage results, about half of them with random failures. The fake storage finished its operations in order.
- After each sequence, none of these occurred: stored trips with an empty list and no `unread`; a trip back after a successful clear; a list that differs from storage without a failed save; screens that disagree; `unread` that stays after a good read.
- The same run on the version from `9847bb9` found the hidden trips 22 times, so the check can see the bug.
- By reading: a read that starts during a clear may show the old list for a moment, but a successful clear removes it and drops later results.
- After a new trip, the store does not read again even if saving failed. The list and the button stay visible, so nothing is hidden.
- Tearing: both values change before any listener runs, and React reads both in the same render. No mixed state was seen.

**Changed behavior:** a failed first read is now tried again at once on the same screen. In a test with the hook only:

| Second read | What the screen shows |
| --- | --- |
| Fails too | The button stays; 2 reads in total, no loop |
| Finds trips | The button, then the list |
| Finds nothing | The button for a moment, then nothing |

**Plan screen when only `unread` is true** (from code, not on a device)
- Seen: "Clear history" alone, without heading or explanation, as after a failed clear. If the widget may also hold a trip, its line is shown too, and it is true.
- Heard: "Clear history: recent searches and the trip on the widget", a button. The dialog text also fits. The button's appearance is not announced, which is acceptable because nothing is asked of the user.
- During a clear the button stays, so a failure can be shown and tried again.

**Policy text**
- The Open-Meteo sentence matches its terms page (90 days), read today. The link targets exist, and the services section links a policy for each service.
- "Stop using the app" is enough to stop sending: requests start only from the open app. Feedback is kept separate correctly.
- Apart from the "tanıtmaz" sentence, Turkish and English say the same.
- Apple 5.1.1(i), third bullet, asks for retention and deletion rules and how to withdraw consent or request deletion. The page now answers it: feedback 12 months, Open-Meteo 90 days, the rest stated as unknown, whom to ask, how to stop. The request for deletion of feedback needs the real email address. Whether Apple accepts "unknown" cannot be checked here.

**KI-32:** correct. `clears` starts at 0 in a new process, `result.tsx` plans the trip from the link again, and `showTripOnWidget` then sees equal counts and writes. It rightly says that Android's part is unconfirmed, and the check is in release.md.

**Baran's points**

| Point | State |
| --- | --- |
| Clear button hidden after a failed read | Resolved |
| Deletion and retention at the services | Resolved; see the first finding |
| "tanıtmaz" | Changed, but needs another edit |
| Old Android link | Openly recorded: KI-32 and an Android check |
| Five test gaps | T-10, still in progress; not judged here |
| Android checks, GitHub settings, dates | Openly left for people in release.md |
| Placeholders public after the merge | Not recorded; see the third finding |

**Checks run in this session:** `npm test` in a clean copy of `d1bbc7c`: `ℹ pass 178`, `ℹ fail 0`. `npm run typecheck` and `npm run lint` in the worktree, with QA's uncommitted files present: no errors, no problems. No device, browser or build.

## Security Review
- No new request, permission, dependency, secret or stored value. `unread` exists only in memory.
- Logging is unchanged.
- The change helps privacy: stored trips can be deleted even if they cannot be read.

## Assumptions
- AsyncStorage finishes operations in the order they were started. The code relied on this before too.

## Risks and open questions
- **non-blocking:** a damaged stored value counts as an empty list, so the button stays hidden although data is stored. implementation.md reports this; it is not in known-issues.md.
- **non-blocking:** the FOSSGIS privacy page refused our tool again, so its retention period is still unread.

## Knowledge updates proposed
- `docs/knowledge/known-issues.md`: the damaged stored value above, if it is accepted.

## Handoff notes
- The two text findings and the checklist go to docs-release-engineer, the comment to software-developer.
- FR-13 still names only two cases in which the button is shown; AC-34 adds the third. One half sentence in FR-13 would align them.

## Re-review (`d1bbc7c..4551232`, 2026-12-30)
**Verdict: APPROVE.** All four findings are resolved. New: 1 MINOR in the manual steps, 1 NIT in the test helper. Neither is in the app.

| Earlier finding | Result |
| --- | --- |
| "We do not know how long" | Resolved in both languages, same meaning |
| Turkish replacement for "tanıtmaz" | Resolved; natural and correct |
| Placeholders before the merge | Resolved in release.md and task.md |
| Comment on the retry | Resolved |
| Damaged stored value (open point) | KI-33 describes `parseRecent` correctly |

**[MINOR] test-report.md:137 - The AC-34 steps leave airplane mode on**
Problem: the steps turn on airplane mode and then ask for a code change and a reopened app. A development build on a real iPhone loads its code from the Mac, so it cannot load the change without a connection.
Fix: after "the trip is listed", add "Turn airplane mode off." Android uses the same steps.

**[NIT] tests/render-screen.ts:166 - `press` also works on a disabled button**
Problem: the fake `Pressable` ignores `disabled`. I made the confirm button permanently busy, which disables it in the app, and all tests still passed.
Fix: in `call`, throw an error if the element's `disabled` is true.

**New tests**
- I repeated Baran's five breaks in a scratch copy, in 9 variants: confirm (2), back (1), hidden error (2), widget-only button (1), clear count (3). Each made at least one new test fail. So did ignoring `unread`, ignoring `clearFailed`, and a tap outside that confirms.
- The fakes are honest for this purpose: screens, dialog, button, hooks and `src/lib/` are the real code; layout, windows and speech are not claimed.
- Not flaky here: 12 runs in a row, 8 at the same time and 3 time zones, no failure. The tests wait for conditions, not for fixed times, and an unexpected network address fails.
- Not caught, so left to the device checks: a missing dialog text, a wrong screen reader tap outside the dialog, and a missing Android live region for the error. AC-13 in the checklist covers the dialog text and the spoken error, but not the tap outside the dialog.
- The AC-35 test looks for key words in one sentence. It finds a removed statement, not a wrong one; the wording still needs a reader.

**Manual steps** (read against the code; not run, and `adb` is not installed here)
- Both full test links pass `parseTripRequest` and give Ankara to Bolu, 3 January 2027, 12:00 in Turkey.
- The package name, scheme, quoting for PowerShell and `am`, `pidof` and `network delay` commands look right. `am kill` after Home is the right way to imitate Android closing the process.
- KI-32: React Native returns the link of the start intent without checking whether the app was reopened from recents, so the case is plausible. The header's back control does not send a new link, as the steps need. The project has no `expo-dev-client`, and a release build is the right choice for this check.

**Checks run in this session:** `npm test` in a clean copy of `4551232`: `ℹ pass 194`, `ℹ fail 0`; the same in the worktree. Typecheck and lint in the worktree, with uncommitted documentation changes present: no errors, no problems. No device, browser or build.

**Security:** no security-relevant change: page texts, tests, documents and one comment.
