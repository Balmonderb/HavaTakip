# Test report — 2026-12-23-privacy-policy
- Agent: qa-engineer · Stage: 6 Testing · Status: complete (automated part); device checks open
- Inputs read: task.md, requirements.md, design.md, implementation.md, docs/knowledge/testing.md, the diff `ea7f68f..d195974`. review.md was not read. For the PR #17 round also T-8 to T-10 and the diff `9847bb9..d1bbc7c`.
- Date: 2026-12-30

## Verdict
**PASS for the automatic criteria**: all 15 pass, no app bug found. **Not ready to merge yet**: the manual criteria are open, and nothing of this feature has run on Android or on a real iPhone.

| Group | Criteria | State |
| --- | --- | --- |
| Automatic | AC-1, 2, 3, 5, 6, 7, 18, 19, 22, 23, 24, 30, 31, 34, 35 | PASS (15 criteria) |
| Review | AC-4, 15, 20, 21, 29, 32 | My check agrees; the reviewer decides |
| Review, stage 8 | AC-16, 17 | Not checked by QA: the documents were written after this stage |
| Manual | AC-8 to 14, 25 to 28, 33 | MANUAL (12 criteria) |

## PR #17 review round
Baran broke the code in five ways and every test still passed. Each break now fails at least one test. The tests draw the real Plan and Forecast screens with real React; only the phone parts are fake (`tests/render-screen.ts`). No new dependency; `render-hook.ts` and `fake-async-storage.ts` are unchanged.

| Break | Test that now fails | On a device |
| --- | --- | --- |
| a. Confirm button does nothing | `AC-8: onaylaninca liste, kayit ve widget bosalir…` and 6 more | AC-8 |
| b. Android back confirms | `AC-8: Android geri tusu pencereyi kapatir, hicbir sey silinmez` | Android, AC-8 back |
| c. A failed clear is not shown | `silme basarisizsa hata ve dugme gorunur…`, `yalnizca liste silinemezse de hata gorunur…`; iPhone announcement: `silme hatasi iOS ta her seferinde…` | Clear error |
| d. Button hidden for a widget-only trip | `AC-9: yalnizca widget ta yolculuk varsa dugme ve aciklama gorunur…` | AC-9 |
| d. Button hidden after a failed read (`unread`) | `AC-34: arama kaydi okunamazsa…` | AC-34 |
| e. Forecast uses a wrong clear count | `planlama surerken gecmis silinirse…`, `daha once silinmis olsa da yeni planlanan…`, `silindikten sonra dil degisince…` | Clear while planning |

**Proof.** In a scratch copy I made 28 breaks one at a time and ran the whole suite each time. The unbroken copy passed 194 of 194; every break made at least one new test fail.

| Group | Breaks tried | Tests that failed, per break |
| --- | --- | --- |
| a | the dialog's button does nothing; `ClearHistory` ignores the confirmation | 7, 7 |
| b | back confirms; back does nothing; tapping outside confirms | 1, 1, 1 |
| c | failure not reported; screen ignores it; text not drawn; no iPhone announcement | 4, 3, 3, 1 |
| d | `onWidget`, `unread`, `clearFailed` or `recent` removed from the condition | 1, 1, 1, 1 |
| e | count read when writing; read after planning; always 0; one too low; read when writing under another name | 3, 2, 1, 2, 2 |
| AC-35 | in each language: 90 days changed; 12 months changed; unknown periods, asking for deletion, or how to stop removed | 1 each (10 breaks) |

The last break of group e passes the older source check in `widget-writes.test.ts`; only the new tests find it. My first version missed the `clearFailed` break, so I added a test for it.

**What these tests cannot show:** that the real Android back button reaches `onRequestClose`, that the dialog can be seen and touched, that TalkBack or VoiceOver speaks the error, and that the real widget is empty. These stay in the manual checklist.

## Acceptance criteria
"Manager" means: done by the manager on an iPhone 18 Pro simulator (iOS 27.2), not by QA. Such a result does not close a criterion for a real iPhone or Android.

| AC | Verify | Evidence | Result |
| --- | --- | --- | --- |
| AC-1 | auto | `AC-1: her sayfanin dili…` | PASS |
| AC-2 | auto | the three `AC-2: …` tests | PASS |
| AC-3 | auto | `AC-3: her sayfa verinin gittigi servisleri…` | PASS |
| AC-4 | review | I read both pages against `places.ts`, `routing.ts`, `weather.ts`, `feedback.ts`, `trip-text.ts`: no false statement found, and both languages say the same | Agrees; reviewer decides |
| AC-5 | auto | `gizlilik politikasi: Turkcede Turkce…` | PASS |
| AC-6 | auto | `gizlilik ve gecmis metinleri her dilde…`, `silme dugmesinin ekran okuyucu adi…`, typecheck | PASS |
| AC-7 | auto | `gecmis silinince…`, `ilk okuma bitmeden silinirse…`, `bir ekranda silinen aramalar…`, `AC-7, AC-27: …` (new) | PASS |
| AC-8 | manual | Manager, `e18606e`: cancel, outside tap and clear pass. Screen logic also automatic now: the four `AC-8: …` tests | MANUAL |
| AC-9 | manual | Manager, `e18606e`: the widget-only line passes. Screen logic also automatic now: the two `AC-9: …` tests | MANUAL |
| AC-10 | manual | Manager: clear passes | MANUAL |
| AC-11 | manual | Manager, `19d388e`: right address, in the in-app browser. The page gives 404 until it is published | MANUAL |
| AC-12, AC-13 | manual | none. balmonderb waived the VoiceOver part on a real iPhone (task.md, 2026-12-30); TalkBack is not waived | MANUAL |
| AC-14 | manual | after publishing | MANUAL |
| AC-15 | review | `package.json`, lock file and `app.config.js` unchanged since `ea7f68f`; `app.json` has only the privacy manifest entry (P2). Inventory tests pass | Agrees |
| AC-16, AC-17 | review | documents of stage 8 | OPEN |
| AC-18 | auto | gates below: 194 of 194, lint, typecheck | PASS |
| AC-19 | auto | `AC-19: …` | PASS |
| AC-20, AC-21, AC-29 | review | Read in both pages. App name and version, cookies and cache match `http.ts` | Agrees |
| AC-22 | auto | `her servise giden istek…` (all six services) | PASS |
| AC-23 | auto | `kimlik ayarlanmamissa (web)…` | PASS |
| AC-24 | auto | `AC-24: ag cagrisi yalnizca…` | PASS |
| AC-25, AC-26 | manual | none | MANUAL |
| AC-27 | manual | Recent trips and note: also `AC-7, AC-27: …` (new). The real widget data, cache and cookies need a device | MANUAL |
| AC-28 | manual | The developer ran it once in headless Chrome, without Google Routes and feedback | MANUAL |
| AC-30 | auto | `yazarken once kayit…`, `kayit yoksa widget bir kez…`, `sirada bekleyen yazma…`, `kayit surerken silinirse…` | PASS |
| AC-31 | auto | `goo.gl linklerinden yalnizca /maps/…` | PASS |
| AC-32 | review | `pages.yml`: job only on `main`, only `docs/site` uploaded, all three SHAs equal their release tags (`git ls-remote`). The environment rule is an admin setting and was not checked | Agrees; setting open |
| AC-33 | manual | none | MANUAL |
| AC-34 | auto | Hook: the seven tests about a failed read in `use-recent-trips.test.ts` (`kayit okunamazsa acik butun ekranlar…` to `silme surerken baslayan okuma…`). Button: `AC-34: arama kaydi okunamazsa…` (new; the criterion asked only for review) | PASS |
| AC-35 | auto | `AC-35: silme bolumu servislerdeki sureleri…` (new). The wording is for the reviewer | PASS |

## Tests added
| File | Test | Proves |
| --- | --- | --- |
| `tests/use-clear-history.test.ts` | `AC-7, AC-27: silinen yolculuktan cihazda iz kalmaz…` | After a full clear, storage holds exactly language, guide and note `0`; still empty after a restart |
| same | `yarim kalan silme yeniden denenince tamamlanir` | After a failed clear, trying again completes it |
| `tests/privacy-policy.test.ts` | `AC-2: yer tutucular vurgulanir ve gizli degildir` | Placeholders are highlighted (NFR-1) and nothing is hidden |
| `tests/widget-writes.test.ts` (new) | `widget a yazan ve bosaltan fonksiyonlari yalnizca use-widget-trip cagirir` | No screen can bypass the clear check. This also guards the later merge with PR #12 |
| same | `tahmin ekrani silme sayisini planlamadan once alir…` | `result.tsx` takes the clear count before planning. No test covered this file before |
| `tests/clear-history-screen.test.ts` (new, PR #17) | 12 tests | Plan screen: when the button shows, confirm, the three ways to cancel, the error |
| `tests/result-screen.test.ts` (new, PR #17) | 3 tests | Forecast screen: a cleared trip does not return to the widget, a new one is written |
| `tests/privacy-policy.test.ts` (PR #17) | `AC-35: …` | Periods, whom to ask, how to stop, feedback separate; looks for key words within one sentence, in any order |
| `tests/render-screen.ts` (new, PR #17) | helper | Draws real screens with small fakes |

**One developer test changed, same check:** `sayfalar baska siteden dosya yuklemez` did fail when a page loaded an outside file, but only after 32 s and without naming the cause. It now fails in under 1 s and prints the element.

**The tests can fail.** In the first round I made 13 breaks one at a time in a scratch copy, in `result.tsx`, both history hooks, `http.ts`, `maps-link.ts`, `privacy.ts` and the pages. Each one made at least one fitting test fail. The restored copy passed 170 of 170.

## Bugs found
None in the app. The slow test above was [NIT] and is fixed.

## Automated checks
Also saved in `checks.md`.

- Commit: `d1bbc7c` on `feature/privacy-policy-pages`
- Uncommitted changes: 9 uncommitted file(s) included: docs/knowledge/known-issues.md, docs/site/privacy/en/index.html, docs/site/privacy/tr/index.html, src/hooks/use-recent-trips.ts, tests/privacy-policy.test.ts, tests/widget-writes.test.ts, tests/clear-history-screen.test.ts, tests/render-screen.ts, tests/result-screen.test.ts
- Run at: 2026-12-30T13:11:21.632Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 0.9s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.0s | no errors |
| test | `npm test` | PASS | 0 | 1.7s | 194 tests: 194 pass, 0 fail |

**Overall: PASS**

## Manual verification checklist
Use a build of the commit to be merged. Labels are in Turkish. **I have not run any of these steps or commands, and nothing of the PR #17 round was run on a device.**

**Test link** (Ankara to Bolu, leaving 3 January 2027, 12:00 in Turkey). After that day, replace the number `1798966800000` with a time in the next 14 days, in milliseconds:
```
havatakip://result?trip=%7B%22origin%22%3A%7B%22name%22%3A%22Ankara%22%2C%22latitude%22%3A39.92%2C%22longitude%22%3A32.85%7D%2C%22destination%22%3A%7B%22name%22%3A%22Bolu%22%2C%22latitude%22%3A40.73%2C%22longitude%22%3A31.61%7D%2C%22via%22%3A%5B%5D%2C%22avoid%22%3A%5B%5D%2C%22departure%22%3A1798966800000%7D
```

**Forcing a clear error:** on a development build, temporarily add `return false;` as the first line of `clearTripWidget` in `src/widgets/update.ts`. Undo it with `git restore src/widgets/update.ts`, and do not commit it.

**Forcing a failed read (AC-34):** on a development build, temporarily add `throw new Error('test');` as the first line inside `try` in `load()` in `src/hooks/use-recent-trips.ts`, then close and reopen the app. Now every read of the recent trips fails. Undo it with `git restore src/hooks/use-recent-trips.ts`, and do not commit it.

### iPhone
Already done by the manager on the simulator, not to be repeated there:
- [x] `e18606e`: cancel, outside tap, clear, the widget-only line, a second Plan screen, language change on an old forecast
- [x] `19d388e`: place search right after a clear, link address, dark mode, largest text size

On a real iPhone:
- [ ] **AC-8** Plan two trips, go back. "Geçmişi temizle", then "Vazgeç": the list stays. Again, then "Temizle": the section disappears at once. Tap a place field: the screen still reacts. Close and reopen the app: still empty.
- [ ] **AC-10** With the widget on the home screen, plan a trip: the widget shows it. Clear: the widget shows "Bir yolculuk planlayın / Plan a trip". Plan again: it fills again.
- [ ] **AC-9** After a clear there is no clear button. Open the test link, go back: "Son yolculuk widget için saklanıyor." and the button appear. Clear: both disappear and the widget is empty.
- [ ] **Clear error, visible** Force a clear error (above), then clear: the dialog closes, and "Geçmişin tamamı temizlenemedi. Tekrar deneyin." and the clear button are shown.
- [ ] **AC-34** The list must hold a trip while the widget is empty; otherwise the widget alone would show the button. Clear. Pick two places that you have not planned yet, turn on airplane mode, tap "Hemen yola çık": the forecast shows an error, and the widget stays empty. Go back: the trip is listed. Turn airplane mode off. Force a failed read (above) and reopen the app: the list and the widget line are missing, but "Geçmişi temizle" is there. Tap it, then "Temizle": the button disappears. Undo the change and reopen: the list is still empty.
- [ ] **Clear while planning** Plan one trip, so that there is something to clear. In the iPhone's Developer settings turn on Network Link Conditioner with "Very Bad Network". Close and reopen the app. Open the test link from Safari's address bar; while it is loading, open `havatakip:///` the same way and clear on that Plan screen. Go back to the forecast: once it is shown, the widget is still empty. It proves nothing if the forecast was ready before you cleared, or if it ends in an error; then repeat.
- [ ] **AC-11** Fill in the form, tap "Gizlilik politikası": the address ends in `/tr/`. Close the page: the form is unchanged. In English and Spanish it ends in `/en/`. Before publishing, 404 is expected.
- [ ] **AC-12** Airplane mode, tap the link: an offline page or a message, no crash.
- [ ] **AC-13** VoiceOver: the link is read as a link, the clear button as "Geçmişi temizle: son aramalar ve widget’taki yolculuk", button. In the dialog, title, text, "Temizle" and "Vazgeç" are all read and work. Nothing behind the dialog can be reached.
- [ ] **AC-13, error** Force a clear error (above) with VoiceOver on, then clear: "Geçmişin tamamı temizlenemedi. Tekrar deneyin." is spoken after the dialog closes. Clear again: it is spoken again.
- [ ] **AC-33** The search note is visible under the destination field in all three languages, and VoiceOver reads it.
- [ ] **AC-26** Paste a Google and an Apple short link: the same stops as in the Maps app. Send feedback: the row arrives in the form. Once from an EU connection.
- [ ] **Manifest** In the new build, the app's `PrivacyInfo.xcprivacy` lists `CA92.1` and `1C8F.1` for `UserDefaults`.

**AC-25 and AC-27**, on a simulator with a fresh install (Mac):
1. [ ] Search two places, plan a trip, open a Google and an Apple short link, send feedback. Close the app.
2. [ ] `D=$(xcrun simctl get_app_container booted com.havatakip.app data)`
3. [ ] `grep -rlaE 'photon.komoot|project-osrm|open-meteo|goo.gl|maps.apple|docs.google|routes.googleapis' "$D/Library/Caches" "$D/Library/Cookies"` lists nothing. A missing folder is fine. If a file is listed, note its name: the map component keeps files of its own.
4. [ ] Clear history. The same command, with the two place names as the pattern, over `"$D"` and the folders from `xcrun simctl get_app_container booted com.havatakip.app groups`, lists nothing. A hit in a snapshot or in the storage of the map is outside AC-27.
5. [ ] **Control:** repeat steps 1 to 3 with a build of `474fb98` (before FR-21). It must list files; otherwise the check proves nothing.

### Android
For Baran, on Windows with the emulator (with Google Play), development build. Use PowerShell. Nothing here has been tried on Android yet.
- [ ] **AC-8** Same steps as on the iPhone. In the dialog, "Temizle" really clears: list and widget are empty.
- [ ] **AC-8, back** With a trip in the list and on the widget, open the dialog and press back, once with the button and once with the back gesture: the dialog closes, the app stays open, and list and widget are unchanged. Close and reopen the app: the trip is still listed.
- [ ] **Clear error, visible**, **AC-34** Same steps as on the iPhone.
- [ ] **Clear while planning** Plan one trip, then close and reopen the app. `adb emu network delay 2000`. Open the test link (command under AC-9); while it is loading, run the same command with `havatakip:///` and clear on that Plan screen. Go back to the forecast: once it is shown, the widget is still empty. It proves nothing if the forecast was ready before you cleared, or if it ends in an error; then repeat with another delay. Afterwards `adb emu network delay none`.
- [ ] **AC-10** Add the widget, plan a trip, clear: the widget shows "Bir yolculuk planlayın / Plan a trip" without opening the app again. Plan again: it fills again.
- [ ] **AC-9** Same steps as on the iPhone. Open the test link with `adb shell "am start -a android.intent.action.VIEW -d 'LINK'"`.
- [ ] **Second Plan screen** With a forecast open, run the same command with `havatakip:///`. Clear there, then go back: no Plan screen shows the old list. Plan a trip: only this one is listed.
- [ ] **AC-11, AC-12, AC-33** Same steps as on the iPhone.
- [ ] **AC-13, dialog** TalkBack: the link and the clear button are read with name and role. In the dialog, title, text, "Temizle" and "Vazgeç" are read and work, and nothing behind it can be reached.
- [ ] **AC-13, clear error** Force a clear error (above) with TalkBack on, then clear: "Geçmişin tamamı temizlenemedi. Tekrar deneyin." is spoken without touching it. The recent trips are gone and the button stays. Clear again: spoken again. This checks `bc532e7`.
- [ ] **AC-13, link error** `adb shell pm disable-user --user 0 com.android.chrome` (and any other browser). With TalkBack on, tap the link: "Sayfa açılamadı. …" appears above the link and is spoken. No crash. Then `adb shell pm enable com.android.chrome`.
- [ ] **Dialog display** Android 12 to 14, light theme: the status bar icons stay readable while the dialog is open. Largest font and display size: the dialog scrolls and both buttons can be reached. Change the display size with the dialog open: the dialog fits the new width.
- [ ] **AC-26** Same steps as on the iPhone. This is the first check of short links without cookies on Android.

**Old link after a restart (KI-32).** Use a release build (`npx expo run:android --variant release`), so that the restart does not depend on the development server. The test link's date must still be in the future. Put the widget on the home screen.
1. [ ] Start cold, so that the link is what starts the app: `adb shell am force-stop com.havatakip.app`
2. [ ] Open the link (PowerShell, one line):
   ```
   adb shell "am start -W -a android.intent.action.VIEW -d 'havatakip://result?trip=%7B%22origin%22%3A%7B%22name%22%3A%22Ankara%22%2C%22latitude%22%3A39.92%2C%22longitude%22%3A32.85%7D%2C%22destination%22%3A%7B%22name%22%3A%22Bolu%22%2C%22latitude%22%3A40.73%2C%22longitude%22%3A31.61%7D%2C%22via%22%3A%5B%5D%2C%22avoid%22%3A%5B%5D%2C%22departure%22%3A1798966800000%7D' com.havatakip.app"
   ```
   The forecast "Ankara → Bolu" opens and the widget shows it.
3. [ ] Go to the Plan screen with the back control in the app header (do not send another link, which could replace the first one). Clear: the widget shows "Bir yolculuk planlayın / Plan a trip".
4. [ ] Press Home (do not swipe the app away). `adb shell pidof com.havatakip.app` prints a number.
5. [ ] End only the process: `adb shell am kill com.havatakip.app`. Then `pidof` prints nothing. If it still prints a number, wait ten seconds and repeat. Do not use `force-stop` here: it is not what Android does when it needs memory.
6. [ ] Open the app from the recent apps list, not from its icon. Wait until loading ends, then go to the home screen.
   - **Good:** the widget is still empty.
   - **KI-32 confirmed:** the widget shows "Ankara → Bolu" again.
   - In both cases write down which screen opened. If the Plan screen opened, Android did not deliver the link again.
7. [ ] Repeat steps 1 to 6, but in step 6 open the app from its icon.
8. [ ] Repeat steps 1 to 6, but open the app from its icon before step 2, so that the link reaches a running app.

A confirmed KI-32 is a known issue, not a new bug: tell the manager, who decides with the stakeholders whether it is fixed before the merge.

**AC-25 and AC-27:**
1. [ ] Fresh install. Search two places, plan a trip, open both short links, send feedback. Close the app.
2. [ ] `adb shell "run-as com.havatakip.app ls -a . cache"` shows which folders exist.
3. [ ] `adb shell "run-as com.havatakip.app grep -rlE 'photon.komoot|project-osrm|open-meteo|goo.gl|maps.apple|docs.google|routes.googleapis' cache app_webview"` lists nothing. The cookie folder `app_webview` is a guess; if step 2 shows another web folder, search that too.
4. [ ] Clear history. The same command with the two place names, over `cache app_webview shared_prefs`, lists nothing. The widget's data is in `shared_prefs/expo.modules.widgets.xml`.
5. [ ] In Android Studio, Database Inspector, database `RKStorage`: no `recent-trips` row, and `widget-trip` is `0`. Do not search the database file itself; it can still hold deleted text, which AC-27 excludes.
6. [ ] **Control:** repeat steps 1 to 3 with a build of `474fb98`. It must list files.

**Backup** (FR-5; proves the policy sentence that a reinstall may bring trips back):
1. [ ] `adb shell bmgr enabled` and `adb shell bmgr list transports`: note the transport marked with `*`. Then `adb shell bmgr transport com.android.localtransport/.LocalTransport`.
2. [ ] Plan a trip, then `adb shell bmgr backupnow com.havatakip.app` reports success.
3. [ ] Uninstall, install the same APK with `adb install`, open the app: the recent trip is back and the clear button is there.
4. [ ] Clear, run `backupnow` again, reinstall again: the list stays empty.
5. [ ] Set the noted transport again with `adb shell bmgr transport NAME`.

If step 3 brings nothing back, report it. The policy says "may", so it stays true, but we would know less than we think.

### Web
In a normal browser:
- [ ] **AC-8** Cancel, clear and reload: as on the phones.
- [ ] **AC-11** The link opens a new tab, not a small window, with the address for the app language.
- [ ] **AC-28** With the console open: search, plan a trip, see weather and map. No CORS error. Use a build with the feedback form and, if used, the Google Routes key; neither was tried on the web.

### After publishing
Before the merge, an admin sets the Pages source to "GitHub Actions" and limits the `github-pages` environment to `main` (AC-32).
- [ ] The workflow run on `main` is green, and both addresses open without signing in.
- [ ] **AC-14** On a phone at 320 px width (or that width in the browser's device mode) with JavaScript off: all text readable, no sideways scrolling, "English" and "Türkçe" lead to each other.
- [ ] **AC-11** On iPhone, Android and web, the app's link now shows the real page in the right language.
- [ ] The dates on both pages are the publishing date. They are 29 December 2026 now.

## Coverage gaps
- **Screens are tested only for clearing history.** The new helper draws the Plan and Forecast screens, but the form, the map, suggestions, feedback and the privacy link are left empty. Layout, touch areas and real windows are never tested.
- **KI-32 has no automatic test.** What Android delivers after a restart can only be seen on Android.
- **`bc532e7` and later have not run on a device.** Of these, only the two `collapsable` props and the `app.json` entry affect the app.
- **Link error on iPhone:** I know no way to cause it without changing code, so its VoiceOver message stays untested.
- **iPhone backup:** that a restore brings the widget's trip back was not tried and needs a second phone or a reset. Only the missing note is tested automatically.
- **Two browser tabs** can write a cleared trip back. Already known; web is not a release target.

## Assumptions
- `474fb98`, the commit before FR-21, is the right control build.

## Risks and open questions
- **blocking for the merge:** Android checks, above all AC-25 and TalkBack. Cookies and cache on Android are known only from source code.
- **non-blocking:** the tests accept the placeholders, so only the checklist in `release.md` stops a release that still has them.

## Knowledge updates proposed
- `docs/knowledge/testing.md`: do not pass page elements to `assert.deepEqual`; compare their text or count. Otherwise a failure takes half a minute and hides its cause.
- `docs/knowledge/testing.md` (PR #17): "there is no component or screen test setup" is no longer true. `tests/render-screen.ts` draws the real screens with small fakes; use `openApp()`, then `open('app/index.tsx')`. A new import in a screen may need a fake there.
- `docs/knowledge/testing.md`: `tests/widget-writes.test.ts` must be updated when another screen may write to the widget.

## Handoff notes
- To commit for the PR #17 round: in `tests/`, `render-screen.ts`, `clear-history-screen.test.ts`, `result-screen.test.ts` (new), `privacy-policy.test.ts` and `widget-writes.test.ts` (comment only); also `checks.md` and this report.
- While I tested, other agents changed the policy pages, a comment in `use-recent-trips.ts` and three documents (not committed). The proof and the checks include those changes.
- PR #12 adds `refreshTripWidget`, which only calls `reload()`. The new widget test allows that.
