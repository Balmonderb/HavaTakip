# Implementation — 2026-12-27-sunset-theme
- Agent: software-developer · Stage: 5 Implementation · Status: partial (T-1 to T-10 of 13; T-11 to T-13 not started). T-1 to T-8 are committed and accepted
- Inputs read: task.md, design.md, requirements.md, `reference/`, AGENTS.md, docs/knowledge/testing.md, installed source of react-native-maps 1.29.11, react-native 0.88.2, react-native-web and leaflet, preview commit `8c097bd` (read only), Expo SDK 58 docs for [map view](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [app config](https://docs.expo.dev/versions/v58.0.0/config/app/) and [splash screen](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/)
- Date: 2026-12-30, updated 2026-12-31 (T-10)

## Summary
- **T-1:** the shared text, summary and widget data of `67e5089` are saved for 9 trips in tr, en and es. The test runs today's code against them.
- **T-2:** the theme B colors are in `src/lib/colors.ts` with a contrast test. All existing screens take the new colors at once.
- **T-3:** new functions and texts, only additions. No screen uses them yet. `tripTimes`, `arrivalNote`, `summarize`, `details`, `describe` and `severityOf` are unchanged.
- **T-4:** new app icon, Android layers, splash, favicon, header logo and opening screen. The native builds and the splash measurement are not done; the manager does them.
- **T-5:** the map labels show a drawn weather icon, the temperature and a sign (triangle, octagon, or `?` for an incomplete forecast), the same on phone and web. Warnings lie above other labels, the selected label above all. Checked in a browser with prepared data; **not run on iOS or Android**, and VoiceOver is not tried.
- **T-6:** new `Card` and `ErrorBox` (used since T-9), and `Button` in the theme look: `onAccent` text on the filled button, outlined secondary button, optional `icon`. Every existing button changes at once; no button passes an icon yet.
- **T-7:** header and language menu show codes instead of flags, with drawn icons for back, arrow and check mark. The "?" and language buttons are at least 44 points high and wide. At very large text sizes the app name stays on one line and shrinks (see below). Checked in a browser at normal text size; **not run on iOS or Android**.
- **T-8:** each guide step shows a drawn picture in a circle; "Read the forecast" shows check, triangle and octagon side by side, and its text names them. The round feedback button is white (dark: card color) with a drawn speech bubble that does not grow with the text. The feedback window has the theme look and now scrolls when large text does not fit. Checked in a browser; **not run on iOS or Android**.
- **T-9:** the Plan screen follows the design: form card with bordered fields, results in their own card with two lines and the "Bölge" mark, red error box, cards for recent trips, link and time planner. One search (`usePlaceSearch`) follows the field typed in last. Checked in a browser; **not run on iOS or Android**.
- **T-10:** the lamp is a round button. Its label and help line show while the card is open. Card and button scroll together when they do not fit. `check`, `apply` and the saved arrival target are unchanged. Checked in a browser; **not run on iOS or Android**.

## Changed files
No file belongs to two tasks. Commit in the order T-1 to T-4 (T-4's test imports `colors.ts` from T-2).

| File | Change | Task |
| --- | --- | --- |
| `tests/fixtures/expected-texts.json` | new: trips and the texts of `67e5089` | T-1 |
| `tests/expected-texts.test.ts` | new | T-1 |
| `src/lib/colors.ts` | new: `Colors`, `SplashColors`, `ThemeColor` | T-2 |
| `src/constants/theme.ts` | re-exports the colors; `SheetOverlap`, `Shadow`; `SeverityColors` is a temporary alias of the light values | T-2 |
| `src/components/themed-text.tsx` | unused `link` and `linkPrimary` removed | T-2 |
| `tests/colors.test.ts` | new | T-2 |
| `src/lib/weather.ts` | `WeatherIconName`, `weatherIcon` | T-3 |
| `src/lib/markers.ts` | `markerLayer` | T-3 |
| `src/lib/trip-text.ts` | `tripStats`, `spokenWeather`, `spokenPoint` | T-3 |
| `src/lib/places.ts` | `PlaceField` (moved), `End`, `splitPlaceName`, `searchTarget` | T-3 |
| `src/lib/strings.ts`, `src/lib/locales/es.ts` | `result.departs`, `duration`, `distance`, `arrival`, `severity`; `planner.suggestHelp` | T-3 |
| `src/components/place-input.tsx`, `src/app/index.tsx` | type import only | T-3 |
| `tests/theme-logic.test.ts` | new | T-3 |
| `app.json` | adaptive icon layers, splash light/dark, `imageWidth` 150 | T-4 |
| `assets/logo/app-icon.svg`, `app-icon-rounded.svg`, `app-icon-android-{background,foreground,monochrome}.svg` | new sources | T-4 |
| `assets/logo/pin.svg` | deleted | T-4 |
| `assets/images/{icon,logo,splash-icon,favicon}.png`, `android-icon-{background,foreground,monochrome}.png` | new art (`android-icon-background.png` is a new file) | T-4 |
| `src/components/opening-screen.tsx` | splash colors by mode, logo 150 | T-4 |
| `tests/app-icon.test.ts` | new | T-4 |
| `assets/images/weather/*` (38), `assets/images/ui/*` (13) | new, from `8c097bd` without `plus` and `minus`; 183 KB | T-5 |
| `src/components/icon.tsx` | new: `Icon`, `SeverityIcon` (first used in T-11) | T-5 |
| `src/components/weather-icon.tsx` | new: `WeatherIcon`, one explicit file per name and mode | T-5 |
| `src/components/map-label.tsx` | new: the label for all platforms | T-5 |
| `src/components/route-map.tsx` | theme colors, new label, order, spoken text, map padding, Android redraw | T-5 |
| `src/components/route-map.web.tsx` | label drawn by React, theme colors, order, attribution margin | T-5 |
| `src/lib/markers.ts` | `mapSign` | T-5 |
| `tests/icons.test.ts` | new | T-5 |
| `tests/theme-logic.test.ts` | one test added | T-5 |
| `src/components/card.tsx`, `src/components/error-box.tsx` | new | T-6 |
| `src/components/button.tsx` | theme colors, `icon`, border, rounder corners; long titles wrap centered | T-6 |
| `src/components/app-header.tsx` | codes, drawn icons, 44-point buttons, name on one line, menu colors | T-7 |
| `src/lib/strings.ts` | `flag` removed from `LANGUAGES` | T-7 |
| `tests/features.test.ts` | flag test removed (AC-25 allows it) | T-7 |
| `src/lib/guide-pictures.ts` | new: `GUIDE_PICTURES`, one name per step | T-8 |
| `src/components/tutorial.tsx` | drawn pictures, long active dot, title 26 | T-8 |
| `src/components/feedback-button.tsx` | drawn icon, theme colors, bordered field, scrolling, wrapping rows | T-8 |
| `src/lib/strings.ts`, `src/lib/locales/es.ts` | `icon` removed from the guide steps; lamp, forecast and feedback steps reworded | T-8 |
| `tests/features.test.ts`, `tests/pre-release.test.ts` | the two places AC-25 names | T-8 |
| `src/hooks/use-place-search.ts` | new: the search, moved out of `place-input.tsx` | T-9 |
| `src/components/place-results.tsx` | new: results card, also "searching", "no results" and search errors | T-9 |
| `src/components/place-input.tsx` | field only: start and destination mark, label, border | T-9 |
| `src/app/index.tsx` | cards, one search, `ErrorBox`, link button with icon | T-9 |
| `src/components/trip-planner.tsx` | theme look, 44-point options, wrapping at large text | T-9 |
| `src/app/handle-share.tsx` | spinner in the main color | T-9 |
| `tests/use-place-search.test.ts` | new | T-9 |
| `src/components/suggest-button.tsx` | round lamp, label and help line, scrolling | T-10 |

T-9 and T-10 share no file; T-9 also passes all checks without T-10.
T-6 and T-7 share no file. T-8 depends on T-7 (`strings.ts`, `features.test.ts`).

## Header at very large text (T-7)
**Cause:** the name takes only the room the buttons leave, and it could wrap, so it broke after every letter and made the header as tall as the screen.

**Fix:** the name has `numberOfLines={1}` and `adjustsFontSizeToFit`, as the language names already have since PR #16. KI-13 suggests the same. The fixed line height is removed from the name: on iOS it would not shrink with the text, so the small name would sit too low in a tall line. The "?" button has minimum sizes instead of fixed ones, so it grows. The buttons never shrink.

**Calculated, not seen on a phone.** Mac system font, React Native's factor 3.571 for the largest iPhone size. The name is 20 at normal text size; the header row is about 72 points high instead of 52.

| Screen width | Name on Plan | Name on Result |
| --- | --- | --- |
| 402 (iPhone 18 Pro) | 31 | 23 |
| 375 | 26 | 18 |
| 320 (small iPhone, or display zoom) | 14 | 6, too small to read |

At normal text size the name also shrinks on a 320-point wide Result header, to 16.

**Not chosen:** putting the name on its own line at large sizes. It would show the name larger, but take about 80 points from the map, and the layout would depend on a text size value that can be out of date (D-012).

## Floating buttons and hidden content (T-10)
- **Closed:** both buttons keep 56 points at every text size. The bottom padding of the screen already fits that, so the end of the form ("Linkteki rotayı al") can be scrolled above them. Before scrolling, the buttons still lie over the form, as in the design pictures.
- **Open:** the lamp's label wraps and is never shortened. If card and button are taller than the screen, they scroll together below the header, starting at the card. The form behind an open card is reached by closing it (✕), as today.
- The shadow sits on the outer box while closed, because a ScrollView cuts off shadows. While open, padding inside leaves room for it.
- The button is never rebuilt when the card opens, so a screen reader should keep its focus. The scroll position returns to the top when the state changes; otherwise the closed lamp could be scrolled out of view on iPhone.

## How the fixture was made (T-1)
The trips are stored in the fixture's `trips`; `expected` comes only from the old code. Time zone: Europe/Istanbul. Trips: all good; good, caution, danger and missing points; one of each; mixed with incomplete points; only incomplete; arrival on the next day; planned by arrival, on time and too late; every weather code. To repeat it, save the script below outside the repository and run:

```bash
mkdir <empty folder> && git archive 67e5089 src/lib | tar -x -C <empty folder>
node --no-warnings generate.mjs <empty folder> tests/fixtures/expected-texts.json
git diff --exit-code tests/fixtures   # no difference expected
```

```js
// Eski kodun metinlerini fixture'a yazar: node generate.mjs <arsiv klasoru> <fixture>
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [, , archive, file] = process.argv;
const fixture = JSON.parse(readFileSync(file, 'utf8'));
process.env.TZ = fixture.timeZone;
const lib = (name) => import(pathToFileURL(resolve(archive, 'src/lib', name)).href);
const { STRINGS } = await lib('strings.ts');
const { severityOf } = await lib('weather.ts');
const { shareMessage, summarize, tripTitle } = await lib('trip-text.ts');
const { widgetTimeline } = await lib('widget-data.ts');
const place = (name) => ({ name, latitude: 0, longitude: 0 });
fixture.expected = {};
for (const language of ['tr', 'en', 'es']) {
  const t = STRINGS[language];
  fixture.expected[language] = {};
  for (const [name, saved] of Object.entries(fixture.trips)) {
    const points = saved.points.map((p) => ({ latitude: 0, longitude: 0, path: [], ...p, eta: new Date(p.eta), severity: severityOf(p.weather) }));
    const request = { origin: place(saved.origin), destination: place(saved.destination), via: [], departure: points[0].eta.getTime() };
    const trip = { points, distance: saved.distance, duration: saved.duration, source: 'osrm',
      ...(saved.arriveBy && { arriveBy: new Date(saved.arriveBy), late: saved.late }) };
    fixture.expected[language][name] = {
      share: shareMessage(request, trip, t),
      summary: summarize(points, t),
      widget: JSON.parse(JSON.stringify(widgetTimeline(points, tripTitle(request), t, new Date(saved.now)))),
    };
  }
}
writeFileSync(file, JSON.stringify(fixture, null, 1) + '\n');
```

Never regenerate it with the current code: the test would then compare the code with itself.

## How the PNG files were made (T-4)
On the Mac, from `assets/logo/`:

```bash
for n in background foreground monochrome; do
  sips -s format png assets/logo/app-icon-android-$n.svg --out assets/images/android-icon-$n.png
done
sips -s format png -z 768 768 assets/logo/app-icon-rounded.svg --out assets/images/splash-icon.png
sips -s format png -z 256 256 assets/logo/app-icon-rounded.svg --out assets/images/logo.png
sips -s format png -z 64 64 assets/logo/app-icon-rounded.svg --out assets/images/favicon.png
# icon.png must have no alpha channel; headless Chrome writes RGB
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=<temp folder> \
  --hide-scrollbars --force-device-scale-factor=1 --window-size=1024,1024 \
  --screenshot="$PWD/assets/images/icon.png" "file://$PWD/assets/logo/app-icon.svg"
```

Checked on the rendered files:
- `icon.png` is 1024 × 1024, RGB, no alpha. The Android layers are 1024 × 1024. Sampled pixels match the SVG colors. All seven files together are 172 KB on disk.
- Safe zone: cloud and sun reach 217 px from the center; the safe circle has a radius of 313 px. Ground and road run to the edge on purpose, as in the approved drawing.
- Rounded logo (corner radius 229 of 1024): drawn at 150 it stays inside the 192 dp circle of Android 12.
- I viewed the icon, round and square masks, single-color layer, splash in both modes, header logo and favicon in a browser render. They match `reference/app-icon.jpg`. No device or simulator was used.

## VoiceOver on the iPhone map (T-5)
**In the code: variant 1 of the design**, `accessibilityLabel` on the marker. Its text now has severity, temperature, weather and "veri eksik". Variant 2 is not in the code.

**What the source shows (react-native-maps 1.29.11):** variant 1 will probably not be spoken.
- The label is set on the outer view `RNMapsMarkerView` (`[super updateProps:]` at the end of its `updateProps`).
- Only the inner `AIRMapMarker` is put on the map (`RNMapsMapView.mm:445-447`). It is an accessibility element (`AIRMapMarkerManager.m:30`), so its children are hidden, and nothing copies the label to it.
- `title` does reach the inner view. That MapKit speaks it is an assumption; MapKit's source is closed.

**Steps on a real iPhone**
1. Open a result with a caution or danger point.
2. Settings > Accessibility > VoiceOver: on. (Asking Siri "Turn on VoiceOver" also works.)
3. Touch a map label with a triangle or octagon, then swipe right to reach the others.
4. Pass: it says, for example, "Dikkat, 12°, Yağmur". Also try a point with an incomplete forecast ("veri eksik") if there is one.
5. If it says nothing, or something without weather and severity, variant 1 has failed. Try variant 2.

**Variant 2**, in `PointMarker` of `route-map.tsx`; also import `Callout` from `react-native-maps`:

```tsx
<Marker title={Platform.OS === 'ios' ? spokenWeather(point, t) : undefined} /* other props as now */>
  <MapLabel point={point} selected={selected} onImageLoad={redraw} />
  {Platform.OS === 'ios' && <Callout tooltip />}
</Marker>
```

Repeat steps 3 and 4. Then, without VoiceOver, tap labels in the middle and at the edge of the map: no bubble, no unexpected map movement (the callout code can move the map, `AIRMap.mm:316`), and selection and order still work. If variant 2 fails or disturbs any of this, A2 applies: the list is enough. The list rows get their full spoken text in T-11.

## Tests added or updated
- `expected-texts.test.ts` (4): the saved trips cover all cases; shared text, summary and widget data are identical to `67e5089` (AC-10, AC-28, automatic part of AC-35). It also passed with the machine set to another time zone.
- `colors.test.ts` (5): contrast formula; text 4.5:1; symbols and borders 3:1; white name on the splash; every color is in a list or exempt (AC-1, AC-2).
- `theme-logic.test.ts` (9): icon equals `describe()` for codes 0 to 99, day and night, all 19 used; night versions (AC-7); label order (AC-33); box values (AC-14); spoken texts; name in two lines; which field the results follow; new texts not empty.
- `app-icon.test.ts` (4): AC-21.
- `icons.test.ts` (2, T-5): each of the 19 names `weatherIcon` returns has its light and dark file, camelCase matched to kebab-case (AC-6); the 13 button icons too; the folders hold no unused file; all are square, transparent and of the expected size.
- `theme-logic.test.ts` (+1, T-5): `mapSign` for all five kinds of points, and warnings with incomplete data (map part of AC-8, automatic).

T-1 to T-5 changed no existing test. **T-6 and T-7 add none:** they change no logic in `src/lib/`, and there is no component test setup (testing.md). T-7 removes the flag test "dil listesinde her dilin bayragi var", so the count goes from 137 to 136.

**T-8 adds no test and removes none** (still 136):
- `features.test.ts`, guide test: the step-icon line is replaced by two checks: every language has as many steps as `GUIDE_PICTURES`, and no title or body contains 💡 or 💬 (AC-18).
- `pre-release.test.ts`: the forecast step is found by the position of `severity`. The safety-sentence checks are unchanged.

**T-9 adds 7 tests** in `use-place-search.test.ts` (136 to 143): one request after typing stops, with the region mark; no search for short text or a picked place; an old request is cancelled and its late answer ignored; picking clears the results; switching fields never shows the other field's results; no results, error and recovery; a language change searches again. **T-10 adds none:** it changes only the display.

## Deviations from the plan
- None in files.
- **T-9, large text (AC-24), not in the design:** day options and the recent trips wrap instead of running off the screen or being cut with "…". The time shrinks to fit between − and +, and − and + grow at most 1.5 times, because their round buttons have a fixed size.
- **T-9, text fields:** the three fields get the text size key, as `ThemedText` has (D-012). Changing the text size while typing closes the keyboard; the text stays.
- **T-9, small choices:** start and destination marks sit beside the labels, because the fields now have borders. "Bölge" is a small mark beside the first line. "Kaldır" is a text button, as in the picture.
- **Not built:** "Geçmişi temizle" and "Gizlilik politikası" in the pictures belong to the privacy task.
- **T-8, addition in the feedback window:** its content is now in a `ScrollView`, and "Kapat" and "Hata" move to the next line when they do not fit. The design does not mention this. Without it, "Gönder" would be below the edge at the largest text size (AC-24). Side effect: a tap beside the field now closes the keyboard; buttons still react to the first tap.
- **T-8, small choice:** the circle stays at 120 points and becomes a wider pill for the three severity symbols, so that they keep the 48 points of the design.
- **T-7, small choices where the plan is silent:** the line under the header is gone, as in the design pictures; menu rows are 50 points high instead of 44.
- **T-5, small addition:** on Android `redraw()` also runs after each render of a marker, not only when an icon loads. A selected label keeps its outer size, as the design wants, so the library gets no size change and would not redraw the thicker border.
- **T-5, web:** a theme change repaints the route line without moving the map. The preview reset the view.
- Preview and requirements table: no differing color value. The preview's `dangerSoft` is now `errorSoft`, as the design says.
- Text choice: the Turkish help line is "Havası daha iyi bir kalkış önerir" (Q7 fixes the meaning, not the wording).
- "Good" is spoken too ("İyi"), because the list will show a check mark for it. FR-4 requires only caution and danger.

## Checks run
The gates ran after each task, always on all uncommitted work so far:

| After | Result | Tests |
| --- | --- | --- |
| T-1 | PASS | 116 pass, 0 fail |
| T-2 | PASS | 121 pass, 0 fail |
| T-3 | PASS | 130 pass, 0 fail |
| T-4 | PASS | 134 pass, 0 fail |

After the T-1 run the fixture was made smaller (fewer widget entries, less indentation) and generated again from `67e5089`, still before any text code changed. The later runs cover that version.

| T-5 | PASS | 137 pass, 0 fail |
| T-6 | PASS | 137 pass, 0 fail |
| T-7 | PASS | 136 pass, 0 fail (flag test removed) |

| T-8 | PASS | 136 pass, 0 fail |
| T-9 alone | PASS | 143 pass, 0 fail (lint, typecheck and tests in a temporary copy of `9a30a2d` with only the T-9 files) |
| T-10 | PASS | 143 pass, 0 fail |

T-1 to T-8 were committed after these runs. Report after T-10 (includes T-9):

## Automated checks

- Commit: `9a30a2d` on `feature/sunset-theme`
- Uncommitted changes: 8 uncommitted file(s) included: src/app/handle-share.tsx, src/app/index.tsx, src/components/place-input.tsx, src/components/suggest-button.tsx, src/components/trip-planner.tsx, src/components/place-results.tsx, src/hooks/use-place-search.ts, tests/use-place-search.test.ts
- Run at: 2026-12-31T07:38:05.974Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 0.8s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.7s | 143 tests: 143 pass, 0 fail |

**Overall: PASS**

Also run for T-9 and T-10, output in a temporary folder:
- `npx expo export` for web, iOS and Android: all three finished without an error. This proves the bundles build, not that they work on a phone.
- The web version in headless Chrome, 402 × 780, with invented places, route and weather. Light: empty form, error box, searching, results, picked places, lamp card (no places, searching, better time found, applied), planner. Dark: planner, no better time by arrival, no results, search error. The lamp is 56 × 56 closed and returns to that after ✕, "Bu saati kullan" and a change in the form. Every button found on the filled-in form was at least 44 × 44.
- All text enlarged 3.571 times by a script, at 402, 375 and 320 points wide, tr, en and es: the whole lamp label can be reached by scrolling, and the lamp is back in place after closing. At 320, some English words are too long for the button in the browser. The browser cannot show the shrinking time. This is not a phone check.
- This found two mistakes, both fixed: the planner's time was cut off, and recent trips were not centered in their rows.
- Not checked: suggestion "expired" and "error" states, sharing a link, English and Spanish at normal size.

Also run for T-8, output in a temporary folder:
- `npx expo export --platform web` finished without an error.
- That web version in headless Chrome, 402 × 800, Turkish, light and dark: guide, feedback button and window; in light also the "empty message" error. I looked at all 7 guide steps in light, and at steps 1, 6 and 7 in dark.
- Feedback window with all text enlarged 3.571 times by a script: title and "Kapat" complete, "Gönder" reachable by scrolling. This imitates the largest iPhone size; it is not a phone check. Not checked: the guide with large text, English and Spanish on screen, sending a message.

Also run for T-6 and T-7, output in a temporary folder:
- `npx expo export --platform web` finished without an error.
- That web version in headless Chrome, 402 points wide, light and dark: Plan, open language menu, and Result with its error message and retry button (no network). Codes, icons and colors show, no flag; "?" is 44 × 44, the language button 63 × 44, menu rows 50 high; the name is not cut off. Large text, picking a language and `ErrorBox` (not used on a screen yet) were not checked.

Also run for T-5, output in a temporary folder:
- `npx expo export` for web, iOS and Android: all three finished without an error. This proves the bundles build, not that the map works on a phone.
- The web version in headless Chrome, with invented route and weather answers and map tiles blocked: all five kinds of points show the right icon and sign; the title has weather and severity; danger lies above its neighbours and a clicked label above all; a selected label keeps its size (67.9 × 32); switching light/dark changes colors and icons and does not move the map; the attribution sits 22 px above the bottom edge. This check found labels beside their points on first load; fixed and checked again.

Not run: native build, simulator, device, VoiceOver, TalkBack, web with real map tiles.

## Platform notes
**All platforms, now visible:** purple, peach and cream colors on every screen, new header logo, new opening screen, new header and buttons. Apart from that, layout, emoji and texts are as before.

**Unfinished until later tasks, not defects to fix now:**
- Dark mode: list borders use the light severity colors, because of the temporary alias. They have only 2.9 to 3.4:1, on a selected row 2.1 to 2.4:1 (T-11).
- Result screen: the list still has emoji and does not overlap the map yet, so the provider's text sits 22 points above the edge of the map (T-11).
- Widgets keep the old colors (T-12).

**Buttons and header (T-6, T-7), iPhone and Android**
- Largest text size, on Plan and on Result with a trip: the name is on one line, "?" and the code are not cut off, the back button works, and the map is visible. On Android also with the largest display size.
- Change the text size to the largest and back while the app is open: the header returns to its normal height.
- Language menu at the largest size: 3 rows inside the box, each name on one line. The code column is wider than the flag was, so the names have less room. Android also closes KI-17.
- VoiceOver and TalkBack: each language and "Kapat" is a separate element. The code is now read before the name ("TR, Türkçe").
- Light and dark: filled and outlined buttons, also in the guide and the feedback window.
- Airplane mode: header icons, error message and retry button still show (AC-26).

**Guide and feedback (T-8), iPhone and Android**
- Guide in tr, en and es, light and dark: 7 drawn pictures; step 6 shows three symbols and its text names the triangle and octagon and keeps the safety sentences (AC-19).
- Largest text size on Plan: the round feedback button is complete and its icon has the normal size. 
- Feedback window at the largest size, also changed while it is open: scroll to "Gönder", with and without the keyboard. On iPhone the keyboard may cover the last 60 points or so of the scroll area (read from the library source); a tap beside the field closes it.
- At normal size: type a long message, send it, and close the window by swiping down (iPhone) or with the back button (Android).
- Android 12 to 14, light theme: status bar icons are dark in both windows (AC-31).

**Plan screen (T-9), iPhone and Android**
- Search a place in both fields, also with the keyboard open: results can be reached by scrolling and picked with one tap. Type a start without picking it, then pick a destination: the start's results come back.
- VoiceOver and TalkBack: a province row is read with "Bölge"; the error is announced after "Hemen yola çık".
- Largest text size, also changed while the app is open: text in the fields, options on several lines, the whole time visible between − and +.
- Android: the dotted line between the two marks (drawn as in the preview, which ran only on iPhone).
- Share a link from Maps: the form fills in.

**Lamp (T-10), iPhone and Android**
- Scroll to the end of the form at normal and largest size: nothing stays behind the buttons. The form beside the closed lamp reacts to touch.
- Go through the FR-9 table (AC-39). While the card is open, the feedback button still works.
- Largest size: scroll from the card to the end of the help line, then close with ✕; the lamp is at its normal place. Repeat after "Bu saati kullan".
- Shadow: round and not cut off, closed and open, light and dark. This is the most likely difference on Android.
- VoiceOver and TalkBack: the closed lamp says its full label, and the focus stays on it after a tap.

**Map (T-5), iPhone**
- Icons, temperature and signs in light and dark; switch the mode while the map is open. No native change since T-4.
- Tap a label, then select another in the list: the selected label must come to the front. If one selected in the list stays behind, add the selected state to the marker's `key` (design, section 3).
- Largest text size and back: labels stay on their points.
- "Maps" and "Legal" are fully visible. VoiceOver as above.

**Map (T-5), Android; nobody has run it yet**
- First open, also right after a fresh start: every label shows its icon and sign, none blank or late. This is the main risk; if icons stay blank, report before trying anything larger.
- Switch light/dark and change the text size with the map open: icons, colors and size follow, nothing cut off.
- Tap a label, and select one in the list: the thicker border appears and the old one gets thin again.
- Warning labels lie above others; the Google logo is visible. TalkBack does not read the labels (accepted, FR-4).

**Map (T-5), web:** labels and clicks on real map tiles. The tiles stay light in dark mode, as today.

**iPhone (T-4):** delete the app before installing, because iOS can keep the old splash. Check icon, splash and opening screen in light and dark, and the color jump. The simulator does not replace the measurement on a real iPhone (AC-23).
**Android (T-4):** round, square and themed icon; splash logo not cropped; light status bar icons on the opening screen.
**Web (T-4):** favicon.

## Assumptions
- iOS and Android both take the opening screen's color from the system mode, as the splash does. The app has no theme switch.

## Risks and open questions
- **App name at the largest text size, non-blocking:** it gets smaller, not larger, than the text around it. AC-24 says "all text takes the new size", so the stakeholders should accept this when they check it. On a 320-point wide phone with the largest iPhone text size, the name on Result is too small to read. If that matters, hiding the logo there would give it about 46 points more.
- **Whose results the card shows, non-blocking:** after a destination is picked, the card can show results for the start again. It has no heading saying so; the design does not ask for one.
- **VoiceOver on map labels, non-blocking:** variant 1 will probably fail (see above). The fallback A2 is already accepted.
- **Android map icons, non-blocking for T-6:** the redraw follows the library source and was never run.
- **Splash color jump (AC-23), non-blocking:** the values in `app.json` and `SplashColors` are equal and tested; what the phone shows is not measured.
- **New Spanish guide texts (T-8), non-blocking:** not checked by a native speaker (Q8).
- **Guide step 6 names symbols the list does not show yet, non-blocking:** the list gets them in T-11.

## Knowledge updates proposed
- README "Logo": it still names `assets/logo/pin.svg`, which is deleted. Use the commands above.
- `known-issues.md`, after the device checks: remove the app name and the "?" button from KI-13, and note the 320-point case.
- `architecture.md`: `use-place-search`, `place-results`.
- `known-issues.md`: remove the lamp label from KI-13 after the device check.
- `testing.md`: contrast test, expected-texts fixture and its rule.

## Handoff notes
- `app.json` changed, so `ios/` must be generated again before the build.
- The only stale reference to the old art outside the task records is README.md:158.
- T-5 has no native change: a development build with the T-4 icon is enough, a Release build must be built again.
- T-6 to T-8 have no native change.
- T-9 and T-10 have no native change.
- T-11: pass `icon="share"` to the share button.
- The text field in the feedback window (T-8) has no text size key. If it keeps its old size when the text size changes, give it the same `key` as the Plan fields.
- T-11: use `SeverityIcon` and `WeatherIcon` in the list, and `spokenPoint` as the row label. `SeverityColors` is now used only by `result.tsx`.
