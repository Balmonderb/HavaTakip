# Implementation — 2026-12-27-sunset-theme
- Agent: software-developer · Stage: 5 Implementation · Status: partial (T-1 to T-5 of 13; T-6 to T-13 not started). T-1 to T-4 are committed and accepted
- Inputs read: task.md, design.md, requirements.md, `reference/`, AGENTS.md, docs/knowledge/testing.md, installed source of react-native-maps 1.29.11, react-native 0.88.2, react-native-web and leaflet, preview commit `8c097bd` (read only), Expo SDK 58 docs for [map view](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [app config](https://docs.expo.dev/versions/v58.0.0/config/app/) and [splash screen](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/)
- Date: 2026-12-30

## Summary
- **T-1:** the shared text, summary and widget data of `67e5089` are saved for 9 trips in tr, en and es. The test runs today's code against them.
- **T-2:** the theme B colors are in `src/lib/colors.ts` with a contrast test. All existing screens take the new colors at once.
- **T-3:** new functions and texts, only additions. No screen uses them yet. `tripTimes`, `arrivalNote`, `summarize`, `details`, `describe` and `severityOf` are unchanged.
- **T-4:** new app icon, Android layers, splash, favicon, header logo and opening screen. The native builds and the splash measurement are not done; the manager does them.
- **T-5:** the map labels show a drawn weather icon, the temperature and a sign (triangle, octagon, or `?` for an incomplete forecast), the same on phone and web. Warnings lie above other labels, the selected label above all. Checked in a browser with prepared data; **not run on iOS or Android**, and VoiceOver is not tried.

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

No existing test was changed.

## Deviations from the plan
- None in behavior or files.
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

T-1 to T-4 were committed after these runs. Final report for T-5:

## Automated checks

- Commit: `f91a2db` on `feature/sunset-theme`
- Uncommitted changes: 59 uncommitted file(s) included: src/components/route-map.tsx, src/components/route-map.web.tsx, src/lib/markers.ts, tests/theme-logic.test.ts, assets/images/ui/back.png, assets/images/ui/chat.png, assets/images/ui/check.png, assets/images/ui/clock.png, assets/images/ui/down.png, assets/images/ui/lamp.png, assets/images/ui/link.png, assets/images/ui/map.png, assets/images/ui/pin.png, assets/images/ui/share.png, assets/images/ui/stop.png, …
- Run at: 2026-12-30T14:15:04.095Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.2s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 137 tests: 137 pass, 0 fail |

**Overall: PASS**

Also run for T-5, output in a temporary folder:
- `npx expo export` for web, iOS and Android: all three finished without an error. This proves the bundles build, not that the map works on a phone.
- The web version in headless Chrome, with invented route and weather answers and map tiles blocked: all five kinds of points show the right icon and sign; the title has weather and severity; danger lies above its neighbours and a clicked label above all; a selected label keeps its size (67.9 × 32); switching light/dark changes colors and icons and does not move the map; the attribution sits 22 px above the bottom edge. This check found labels beside their points on first load; fixed and checked again.

Not run: native build, simulator, device, VoiceOver, TalkBack, web with real map tiles.

## Platform notes
**All platforms, now visible:** purple, peach and cream colors on every screen, new header logo, new opening screen. Layout, emoji, flags and texts are as before.

**Unfinished until later tasks, not defects to fix now:**
- Dark mode: list borders use the light severity colors, because of the temporary alias. They have only 2.9 to 3.4:1, on a selected row 2.1 to 2.4:1 (T-11).
- Result screen: the list still has emoji and does not overlap the map yet, so the provider's text sits 22 points above the edge of the map (T-11).
- Plan screen: the border of an empty field is very faint in light mode, because it still uses `backgroundSelected` (T-9).
- Widgets keep the old colors (T-12).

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
- **VoiceOver on map labels, non-blocking:** variant 1 will probably fail (see above). The fallback A2 is already accepted.
- **Android map icons, non-blocking for T-6:** the redraw follows the library source and was never run.
- **Splash color jump (AC-23), non-blocking:** the values in `app.json` and `SplashColors` are equal and tested; what the phone shows is not measured.

## Knowledge updates proposed
- README "Logo": it still names `assets/logo/pin.svg`, which is deleted. Use the commands above.
- `testing.md`: contrast test, expected-texts fixture and its rule.

## Handoff notes
- `app.json` changed, so `ios/` must be generated again before the build.
- The only stale reference to the old art outside the task records is README.md:158.
- T-5 has no native change: a development build with the T-4 icon is enough, a Release build must be built again.
- T-11: use `SeverityIcon` and `WeatherIcon` in the list, and `spokenPoint` as the row label. `SeverityColors` is now used only by `result.tsx`.
