# Implementation — 2026-12-27-sunset-theme
- Agent: software-developer · Stage: 5 Implementation · Status: partial (T-1 to T-4 of 13; T-5 to T-13 not started)
- Inputs read: task.md, design.md, requirements.md, `reference/`, AGENTS.md, docs/knowledge/testing.md, preview commit `8c097bd` (read only), Expo SDK 58 docs for [app config](https://docs.expo.dev/versions/v58.0.0/config/app/) and [splash screen](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/)
- Date: 2026-12-30

## Summary
- **T-1:** the shared text, summary and widget data of `67e5089` are saved for 9 trips in tr, en and es. The test runs today's code against them.
- **T-2:** the theme B colors are in `src/lib/colors.ts` with a contrast test. All existing screens take the new colors at once.
- **T-3:** new functions and texts, only additions. No screen uses them yet. `tripTimes`, `arrivalNote`, `summarize`, `details`, `describe` and `severityOf` are unchanged.
- **T-4:** new app icon, Android layers, splash, favicon, header logo and opening screen. The native builds and the splash measurement are not done; the manager does them.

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

## Tests added or updated
- `expected-texts.test.ts` (4): the saved trips cover all cases; shared text, summary and widget data are identical to `67e5089` (AC-10, AC-28, automatic part of AC-35). It also passed with the machine set to another time zone.
- `colors.test.ts` (5): contrast formula; text 4.5:1; symbols and borders 3:1; white name on the splash; every color is in a list or exempt (AC-1, AC-2).
- `theme-logic.test.ts` (9): icon equals `describe()` for codes 0 to 99, day and night, all 19 used; night versions (AC-7); label order (AC-33); box values (AC-14); spoken texts; name in two lines; which field the results follow; new texts not empty. The check that the icon files exist (AC-6) belongs to T-5.
- `app-icon.test.ts` (4): AC-21.

No existing test was changed.

## Deviations from the plan
- None in behavior or files.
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

Final report:

## Automated checks

- Commit: `614b611` on `feature/sunset-theme`
- Uncommitted changes: 31 uncommitted file(s) included: app.json, assets/images/android-icon-foreground.png, assets/images/android-icon-monochrome.png, assets/images/favicon.png, assets/images/icon.png, assets/images/logo.png, assets/images/splash-icon.png, assets/logo/pin.svg, src/app/index.tsx, src/components/opening-screen.tsx, src/components/place-input.tsx, src/components/themed-text.tsx, src/constants/theme.ts, src/lib/locales/es.ts, src/lib/markers.ts, …
- Run at: 2026-12-30T13:41:06.360Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.1s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.3s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 134 tests: 134 pass, 0 fail |

**Overall: PASS**

Not run: native build, prebuild, web export, any device or simulator check.

## Platform notes
**All platforms, now visible:** purple, peach and cream colors on every screen, new header logo, new opening screen. Layout, emoji, flags and texts are as before.

**Unfinished until later tasks, not defects to fix now:**
- Dark mode: list borders, map line and label borders use the light severity colors, because of the temporary alias. In the dark list they have only 2.9 to 3.4:1, on a selected row 2.1 to 2.4:1 (T-5, T-11).
- Plan screen: the border of an empty field is very faint in light mode, because it still uses `backgroundSelected` (T-9).
- Widgets keep the old colors (T-12).

**iPhone:** delete the app before installing, because iOS can keep the old splash. Check icon, splash and opening screen in light and dark, and the color jump. The simulator does not replace the measurement on a real iPhone (AC-23).
**Android:** round, square and themed icon; splash logo not cropped; light status bar icons on the opening screen.
**Web:** favicon.

## Assumptions
- iOS and Android both take the opening screen's color from the system mode, as the splash does. The app has no theme switch.

## Risks and open questions
- **Splash color jump (AC-23), non-blocking:** the values in `app.json` and `SplashColors` are equal and tested; what the phone shows is not measured.

## Knowledge updates proposed
- README "Logo": it still names `assets/logo/pin.svg`, which is deleted. Use the commands above.
- `testing.md`: contrast test, expected-texts fixture and its rule.

## Handoff notes
- `app.json` changed, so `ios/` must be generated again before the build.
- The only stale reference to the old art outside the task records is README.md:158.
- T-5: `weatherIcon` returns camelCase names (`mostlyClearNight`), the preview's files are kebab-case (`mostly-clear-night.png`). `WeatherIcon` needs a map from one to the other.
