# Design and plan — 2026-12-27-sunset-theme
- Agent: mobile-architect · Stage: 3–4 Design and plan · Status: complete
- Inputs read: task.md, requirements.md, `reference/` (images and SVGs), AGENTS.md, workflow §4, docs/knowledge/{architecture,testing,decisions,known-issues}.md, the affected files in `src/`, `app.json`, `app.config.js` and `tests/`; `preview/sunset-theme` (8c097bd), `origin/fix/language-menu-voiceover` (PR #13), `origin/privacy-policy` (PR #10); installed source of expo-widgets 58.0.33, react-native-maps 1.29.11, expo-splash-screen, react-native 0.88.2, react-native-web; Expo SDK 58 docs for [splash screen](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/), [app config](https://docs.expo.dev/versions/v58.0.0/config/app/) and [widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- Date: 2026-12-28, updated by the manager on 2026-12-29: A1 to A4, T-7, T-9 and T-12 after Baran's review of `94efd28`

## Summary for Baran and balmonderb

**What will be built**
- All screens, both widgets, the opening screen and the app icon get the sunset look, in light and dark.
- Weather warnings get a triangle or an octagon as well as a color, in the list, on the map and in the widgets.
- The work is split into 13 small steps. Each one can be reviewed separately.
- No new library, no new permission, no new data sent anywhere.

**What is risky**
1. **VoiceOver on the iPhone map.** From the library source, the label we set on a map marker does not reach VoiceOver. We try a workaround early (T-5). The list always gives the same information.
2. **Icons on the Android map** may appear late or stay blank. The design includes a fix, but only the emulator can prove it.
3. **App icon and opening screen** need a new native build on both phones.

**What you need to decide**

| # | Question | Recommendation | Needed before |
| --- | --- | --- | --- |
| A1 | Do you approve this design and plan (G2)? balmonderb: yes (2026-12-29). Baran: – | Yes | the first code change |
| A2 | (balmonderb: yes, 2026-12-29. Baran: –) If VoiceOver cannot read the iPhone map labels without a visible bubble, may the list alone give this information? | Yes. The same points, weather and warnings are in the list | the end of T-5 |
| A3 | **Settled:** balmonderb has no larger guide pictures (2026-12-29), so the guide shows them smaller: the weather picture at 72 pt, the others at 48 pt | – | – |
| A4 | **Settled:** PR #13 (language menu for VoiceOver) was merged on 2026-12-28 | – | – |

Q4 and Q7 to Q11 have no answer, so their recommendations are built.

**Two small differences from the pictures**
- The start and destination fields each have a visible border. The pictures show none, but you decided that the border shows a picked place (Q12), so it must exist.
- The logo on the opening screen is slightly smaller (150 instead of 160). At 160, Android 12 and later would cut its corners.

---

## Problem Framing
Restyle every screen and both widgets (FR-1 to FR-22) without changing routing, weather rules, stored data or the shared text. The hard parts are not the colors but:
- color values that tests can read, and widget copies that cannot drift (AC-1 to AC-3, AC-21);
- images inside map markers (AC-8, AC-33) and what screen readers get (AC-9);
- widgets that redraw without a new trip (AC-36);
- texts that must stay identical (AC-10, AC-28, AC-35).

## Recommended Design

### 1. Colors
- **New `src/lib/colors.ts`**: plain TypeScript without imports. It exports `Colors` (light, dark), `SplashColors` and `ThemeColor`.
- `src/constants/theme.ts` re-exports them, so existing imports keep working. It keeps `Fonts`, `Spacing` and sizes, and gains `SheetOverlap = 22` and `Shadow` from the preview.
- Token names follow the preview: `text, textSecondary, background, backgroundElement, backgroundSelected, line, field, accent, onAccent, highlight, onHighlight, lamp, lampIcon, error, errorSoft, good, caution, danger, unknown`. The preview's `goodSoft`, `cautionSoft`, `dangerSoft` and `unknownSoft` are dropped; only `errorSoft` remains.
- `SeverityColors` disappears; code uses `theme[severity]`. During the work it is a temporary alias of the light values, removed in T-11.
- The unused `link` and `linkPrimary` types in `themed-text.tsx` are removed. `linkPrimary` holds another old blue (`#3c87f7`) that AC-3 does not list.

**Contrast test:** two lists of pairs, text (4.5:1) and symbol or border (3:1). A token in neither list fails the test unless it is exempt; the only exemption is `line`. I recalculated the severity, text, secondary, main, field and lamp values of the requirements table, and they match.

**Widgets:** only the widget function's body reaches the widget, so each widget repeats its colors as two literals, `const light = {…}` and `const dark = {…}`. The test reads both files as text and compares every value with `Colors`.

### 2. Icons
**The art exists and is usable.** I extracted it from 8c097bd and viewed all weather and button icons:

| Files in the preview | Size | Verdict |
| --- | --- | --- |
| `assets/images/weather/`: 19 icons × light and dark = 38 | 144 px | Reuse. Sharp up to 48 pt on a 3x screen; the list needs 36, the map 22 |
| `assets/images/ui/`: 15 single-color icons | 96 px | Reuse 13, without `plus` and `minus` (FR-6 keeps the characters). Sharp up to 32 pt |
| App icon, splash, favicon, logo | – | **Do not reuse**: they were made for the old sunset road icon |

- **`Icon`** (`icon.tsx`): RN `Image` with `tintColor` from a theme token. **`WeatherIcon`** (`weather-icon.tsx`): picks the light or dark file. Both come from the preview. Both get `fadeDuration={0}` and an optional `onLoad`, needed by the Android map.
- **`SeverityIcon`** (inside `icon.tsx`): `good → check`, `caution → warn`, `danger → stop`, `unknown → nothing` (the question-mark weather icon already says it).
- **`weatherIcon(weather)`** (`weather.ts`) takes its name from `describe(weather).text` and adds `Night` for the three icons that have a night version. The preview repeats the whole chain of code ranges, which could drift from `describe()`. AC-6 then holds by construction.
- Icons are never read aloud themselves; the row or button has the label.

### 3. Map
**One label for all platforms:** new `src/components/map-label.tsx` shows weather icon, temperature and warning symbol. It uses `ThemedText`, which already has the D-012 text key.

**Android.** The marker is a bitmap. The library redraws it when an image loads only if that image is a direct child of the marker (`MapMarker.java`, `hackToHandleDraweeLifecycle`); ours are nested. So:
- each icon's `onLoad` calls `redraw()` on its marker. On Android this sets the bitmap again; on iOS it does nothing;
- `fadeDuration={0}` prevents a half-faded picture in the bitmap;
- the marker `key` contains the color scheme, so a theme change rebuilds it.

**Order (FR-3):** new `markerLayer(severity, selected)` in `markers.ts` returns 1 to 4 from the existing `RANK`, and 5 for the selected label. Native uses it as `zIndex`. Web uses it × 10,000, because Leaflet adds the vertical position to the offset.

On iPhone, a later `zIndex` change updates the layer but not MapKit's `zPriority` (`AIRMapMarker.m:147,401`). If a label selected from the list does not come to the front, add the selected state to the marker `key`.

**Screen readers (FR-4)**

| Platform | What the source shows | Design |
| --- | --- | --- |
| iPhone | The inner marker view is an accessibility element (`AIRMapMarkerManager.m:30`), so its children are hidden, and our label is not copied to it. Today's label probably does not work either | Try in this order in T-5: (1) today's `accessibilityLabel`; (2) `title` plus an empty `<Callout tooltip>`, so that no bubble shows. If neither works, use A2 |
| Android | The label is stored only as a tag. `title` would open a bubble on tap | Not spoken on the map. The list gives the same information. FR-4 allows this |
| Web | Leaflet writes `title` on the marker | `title` contains weather and severity |

**Provider logo (FR-12).** `mapPadding.bottom = SheetOverlap` moves the Apple and Google texts up; the preview screenshot shows this working on the iPhone simulator. On Android the library adds `edgePadding` on top of `mapPadding`, so the preview's extra 22 in `EDGE_PADDING` is not copied. On web, the attribution control gets a bottom margin of `SheetOverlap`.

**Web map.** Each marker becomes a small React component that gives Leaflet an empty element and draws `MapLabel` into it with `createPortal` (`react-dom` is already a dependency). Phone and web then show the same label, and no icon addresses are pasted into an HTML string.

### 4. Screens
- **Result:** `tripStats(trip, t)` in `trip-text.ts` returns `{ departs, duration, distance, arrival }`. `tripTimes`, `arrivalNote` and `summarize` are not touched, because the shared text uses them. The summary stays a plain `ThemedText`.
- **Three boxes:** `flexWrap: 'wrap'`, `flexGrow: 1`, `minWidth: '30%'`, no `numberOfLines`. With large text a box moves to the next line instead of cutting text off.
- **List rows:** `spokenPoint(point, t)` builds the full label (time, distance, severity, temperature, weather, details). An explicit label on the row is the same on VoiceOver and TalkBack.
- **List over map:** a wrapper `View` with `marginTop: -SheetOverlap`, rounded top corners and `overflow: 'hidden'`. Rounding the `FlatList` itself, as in the preview, may not clip its content on Android.
- **Search (FR-19, Q11):** the search moves from `PlaceInput` to a new hook `usePlaceSearch(field)`. A new `PlaceResults` card below the form shows its result. `splitPlaceName(name)` makes the two lines.
- **Which field the card follows:** `searchTarget(last, origin, destination)` in `places.ts` picks the field typed in last. When that field has a picked place, it falls back to the other field if that one has none. Without this, someone who types a start, moves on and picks a destination would have to type the start again.
- **Error box:** `ErrorBox` replaces the preview's `Banner`. It serves only the form error (octagon, `errorSoft`, alert role).
- **Lamp (FR-9):** card and button share one bottom-aligned column, so the card moves up when large text makes the button taller. `minHeight` replaces the fixed height. Label and help line show exactly when `shown` is not null. The label for screen readers stays on the button.
- **Guide:** the `icon` field is removed from the texts. New `src/lib/guide-pictures.ts` lists one picture per step: weather, pin, map, clock, lamp, severity, chat. "Severity" shows check, triangle and octagon together, so the step explains the symbols. A test compares its length with the steps in every language.
- **Touch areas (NFR-3):** the segments and day chips in `trip-planner.tsx` grow from 40 to 44, the header buttons from 36 to 44.
- **D-012:** existing `key` and `onShow` lines are not edited, and no new modal is added. Nothing here assumes that the rule is Android only, so extending it to iOS needs no change in the new parts.

### 5. Widgets
- **Symbols:** `⚠️` (triangle) and `🛑` (octagon) before the time of a caution or danger row, in the Android and the medium iPhone widget. The time line is small text, so the symbol should fit the 60 dp Android column. The small iPhone widget has no severity per row; its status line names the severity.
- **The symbol is chosen in the widget body from `row.severity`, not sent as new data.** After an app update the widget still holds the trip saved by the old version, which would not have a new field. `TripWidgetProps` stays unchanged, and so do both dates (FR-21).
- **iPhone:** the background changes from the system color to the card color. The library evaluates the layout with the current color scheme, so it should follow the phone by itself (AC-36 checks this).
- **Refresh (FR-22):** new `refreshTripWidget()` in `update.ts` loads the widget module, which stores the new layout, and calls `reload()`, which redraws the saved trip. A new hook `useWidgetRefresh()` in `_layout.tsx` calls it on start and when the color scheme changes; on Android also when the app comes to the foreground. Expo Go is skipped as today. The web version does nothing.

### 6. App icon and splash
- **`app.json`:** adaptive icon with `backgroundImage`, `foregroundImage`, `monochromeImage` and `backgroundColor` `#F9A35C`; splash `backgroundColor` `#7A2F86` with `dark.backgroundColor` `#1C1226` and the same image for both; `imageWidth` 150.
- **Why 150:** Android 12+ shows only a circle of 192 dp. A 160 dp logo with rounded corners reaches 98 dp from the center, the circle ends at 96. At 150 it reaches 92. `opening-screen.tsx` uses 150 too.
- **PNG files from the SVGs, without a new dependency (tried in a temporary folder):** `sips` on the Mac renders the SVGs, including the masks of the single-color layer. Its PNGs had an alpha channel, so `icon.png` is made with headless Chrome, which wrote RGB. The SVGs, plus one with rounded corners for logo, splash and favicon, go to `assets/logo/` and replace `pin.svg`.
- **Size:** each of the four rendered files was 20 to 40 KB, so the icon files should stay well below the 1.1 MB estimated in the requirements.

**Splash color jump.** I found no difference in the color definitions: the plugin writes the color as sRGB (`withIosSplashColors.js`, `InterfaceBuilder.js`), and React Native also uses sRGB by default. So the cause is probably not a wrong value in our files. The iPhone launch animation, which blends the first frames, is a candidate, but this is not tested. In T-4:
1. record today's blue build and the new build on a real iPhone (Release);
2. measure the background after the launch animation has ended, on the splash and on the opening screen;
3. if both values match, only the animation differs. If not, AC-23 fails and the task comes back to design.

## Alternatives Considered

| Topic | Alternative | Why not |
| --- | --- | --- |
| Colors | Keep them in `theme.ts` and mock `react-native` in tests | More test machinery for a file that is only data |
| Widget colors | Send them as widget data | Saved trips from the old version would have no colors, and both modes would have to be sent |
| Icons | `react-native-svg` or an icon font | New dependency, ruled out by the requirements |
| Icons | `expo-symbols` | Needs a second path for the other platforms (AGENTS.md rule 6), and it is not the chosen art |
| Map labels | Ready-made marker images | Temperature and text size vary |
| Web map | Keep the HTML string and add `<img>` tags | A second copy of the label, and React Native Web keeps the function that resolves icon addresses private |
| Widget refresh | Android refresh timer or own native code | Q10 recommends refreshing when the app opens; native code is not justified |
| Search | Keep the search in each field and move only the display | Two searches with one display need shared state anyway |

## Key Boundaries

| Place | Content |
| --- | --- |
| `src/lib/` (shared, tested) | `colors.ts`, `guide-pictures.ts`; new functions in `weather.ts`, `markers.ts`, `trip-text.ts`, `places.ts`; texts |
| `src/hooks/` | `use-place-search.ts`, `use-widget-refresh.ts` |
| `src/components/` (shared) | `icon`, `weather-icon`, `card`, `error-box`, `place-results`, `map-label` |
| Platform files | `route-map(.web).tsx`, `trip-widget.{ios,android}.tsx`, `update(.web).ts` |
| Native config | `app.json` only; `app.config.js` is not changed |
| Storage | No new key. Widget storage is written by expo-widgets, as today |

New shared functions:

```ts
weatherIcon(weather: Weather | null): WeatherIconName
markerLayer(severity: Severity, selected: boolean): number
tripStats(trip: Trip, t: Strings): { departs: string; duration: string; distance: string; arrival: string }
spokenPoint(point: TripPoint, t: Strings): string      // list row
spokenWeather(point: TripPoint, t: Strings): string    // map label
splitPlaceName(name: string): { title: string; detail: string }
searchTarget(last: End, origin: PlaceField, destination: PlaceField): End   // End = 'origin' | 'destination'
```

`PlaceField` moves from `place-input.tsx` to `places.ts`, so that `searchTarget` stays free of React Native.

## Security and Privacy
No impact. No new kind of request, permission, key, storage key or dependency. Place searches go to Photon with the same delay and minimum length, for one field at a time. The `trip` link parameter is still checked by `parseTripRequest`.

## Platform Impact

| Platform | Changes | Check on a device |
| --- | --- | --- |
| iPhone | Icon, splash, map padding, widget background | VoiceOver on list and map; label order after selecting in the list; splash color values; widget light and dark without opening the app |
| Android | Adaptive icon with three layers, splash, marker redraw, widget refresh | Icons on the map on first open, after a theme change and after a text size change; Google logo; splash logo not cropped; status bar (AC-31); widget after a light/dark switch; widget columns with large text |
| Web | Labels drawn by React, attribution margin, favicon | Labels, clicks, order, attribution; `npx expo export --platform web` |

A new native build is needed after T-4 and T-12. Everything else can be tried in a development build that already has the app's native modules.

## Decisions
Proposed for `docs/knowledge/decisions.md` after G2:
- **Theme B and "Ufuktaki yol".** Colors live in `src/lib/colors.ts`; a new color must be added to the contrast test. Severity is always color plus symbol. Language codes replace flags, and drawn icons replace 💡 and 💬 (both replace the UX spec).
- **Drawn icons on screens, emoji in widgets and shared text.** Reason: widgets cannot load images from the app bundle, and shared text is plain text.
- **Widgets are redrawn when the app opens.** Consequence: until then, a widget may show the old colors. Widget layouts must accept data saved by an older version.

## Implementation Plan
One developer, one commit per task, in the order listed. Every task ends with lint, typecheck and `npm test`. "Files" are the only files a task may create or change; two tasks share a file only when one depends on the other, directly or through other tasks.

| Task | Description | Files (owned) | Depends on | Parallel? | Verifies | Size |
| --- | --- | --- | --- | --- | --- | --- |
| **T-1** | Save the expected texts before any text code changes. Run the code of `4337b86` (from `git archive`, in a temp folder) with a fixed time zone, in 6 languages: shared text, summary and widget data for the trips in AC-10, AC-28 and AC-35 | `tests/fixtures/expected-texts.json`, `tests/expected-texts.test.ts` | – | no, first | AC-10, AC-28, AC-35 (auto) | S |
| **T-2** | New colors, contrast test, temporary `SeverityColors` alias, unused link types removed | `src/lib/colors.ts`, `src/constants/theme.ts`, `src/components/themed-text.tsx`, `tests/colors.test.ts` | T-1 | no | AC-1, AC-2 (auto) | S |
| **T-3** | New functions (see Key Boundaries) and new texts in 6 languages: departure line, box titles, lamp help line (Q7: "better weather"), spoken severity. Only additions | `src/lib/{weather,markers,trip-text,places,strings}.ts`, `src/lib/locales/*.ts`, `src/components/place-input.tsx` (type import only), `src/app/index.tsx` (type import only), `tests/theme-logic.test.ts` | T-2 | with T-4 | AC-7, AC-14, AC-33 (auto); parts of AC-6, AC-18 | M |
| **T-4** | App icon, adaptive layers, splash, favicon, header logo, opening screen; then a native build on both platforms and the splash measurement | `app.json`, `assets/logo/*`, `assets/images/{icon,logo,splash-icon,favicon,android-icon-*}.png`, `src/components/opening-screen.tsx`, `tests/app-icon.test.ts` | T-2 | with T-3 | AC-21 (auto); AC-22, AC-23, AC-38, opening screen in AC-30 (manual) | M |
| **T-5** | Icon files and components, map label, both maps. **Early because it has the most unknowns.** Includes the VoiceOver trial and the Android marker check; stop and report if either fails | `assets/images/{ui,weather}/*`, `src/components/{icon,weather-icon,map-label,route-map,route-map.web}.tsx`, `tests/icons.test.ts` | T-3 | no | AC-6 (auto); map part of AC-5, AC-8, AC-9, AC-17, AC-33 (manual) | L |
| **T-6** | Shared parts: card, error box, button with icon and `onAccent` text | `src/components/{card,error-box,button}.tsx` | T-5 | no | part of AC-4 | S |
| **T-7** | Header and language menu: codes, no flags, drawn icons, 44-point buttons. `flag` is removed from the language list, and the flag test with it (allowed by AC-25). Keep PR #13's structure, with the backdrop beside the menu. Make the menu box fit all 6 languages at the largest text size (KI-17; likely cause, not tested: `menuName` has `flex: 1`) | `src/components/app-header.tsx`, `src/lib/strings.ts`, `tests/features.test.ts` | T-6 | no | AC-11, header in AC-24, AC-26, AC-27 (manual) | S |
| **T-8** | Guide pictures and texts, feedback window. The step-icon line of the guide test changes (allowed by AC-25). Pictures at the smaller sizes (A3) | `src/components/{tutorial,feedback-button}.tsx`, `src/lib/{guide-pictures,strings}.ts`, `src/lib/locales/*.ts`, `tests/features.test.ts` | T-7 | no | AC-18 (auto); AC-19, AC-31 (manual) | M |
| **T-9** | Plan screen: form card with bordered fields, results card, error box, recent trips, link card, time planner, share spinner | `src/app/{index,handle-share}.tsx`, `src/components/{place-input,place-results,trip-planner}.tsx`, `src/hooks/use-place-search.ts`, `tests/use-place-search.test.ts` | T-6 | no | search hook (auto); AC-34, Plan in AC-4 and AC-24 (manual) | L |
| **T-10** | Round lamp button with label and help line | `src/components/suggest-button.tsx` | T-9 | no | AC-12, AC-13, AC-39 (manual) | S |
| **T-11** | Result screen: boxes, note, plain summary, list rows, overlap. Removes the `SeverityColors` alias | `src/app/result.tsx`, `src/constants/theme.ts` | T-6 | no | AC-9 list, AC-17, AC-29, AC-32, Result in AC-4, AC-24 and AC-26 (manual) | M |
| **T-12** | Widgets: colors, symbols, refresh. The refresh redraws what the widget holds and never writes a trip, so an empty or cleared widget stays empty | `src/widgets/*`, `src/hooks/use-widget-refresh.ts`, `src/app/_layout.tsx`, `tests/widget-colors.test.ts` | T-2 | could run beside T-5 to T-11, but one developer does it here | widget colors in AC-3 (auto); AC-20, AC-35, AC-36 (manual) | M |
| **T-13** | Closing: search for old colors, web export, full gates, check that `package.json` is unchanged | `tests/colors.test.ts` | all | no | AC-3, AC-25 (auto); AC-37 (command) | S |

QA then runs the checks that cover all screens: AC-4, AC-5, AC-24, AC-27 and AC-30. The docs stage updates the README sections named in the requirements and `docs/knowledge/`.

**From the preview (8c097bd):** reuse the weather and button icons, color values, `Icon`, `WeatherIcon`, `Card`, `tripStats`, the box titles and most styles. Do not reuse `Banner`, `worstPoint`, the app icon files, the search layout, the picked-place check mark, the copied weather code chain or the "drier" help texts. The preview is older than PR #11, so take pieces by hand and do not merge or cherry-pick it.

**PR #10** has no code yet, only documents. It will need a heading row with a text button (clear history), a text link, and its own change to `update.ts` for resetting the widget. T-9 leaves room beside the "Recent searches" heading. Whichever lands second adapts.

## Risks
- **Android marker icons:** `redraw()` is based on the library source and was not run. If icons still stay blank, report before trying anything larger.
- **Empty `Callout` on iPhone:** it may change how selecting a marker works. Check tap, selection and order together.
- **Widget symbols** are emoji, so their color does not follow the theme. Their shape carries the meaning.
- **Widget colors on Android** depend on the app context knowing the new mode when the app returns to the front. Check exactly this case (AC-36).
- **Large text:** the lamp button, the three boxes and the map labels are the new places where text could be cut off.
- **Silent text changes:** T-1 must come first; otherwise AC-10 and AC-28 compare new code with itself.

## Assumptions
- PR #11 is in this branch, and the `src/lib` files for texts, summary, weather and widget data are unchanged between `4337b86` and this branch (`git diff --stat` shows only `http.ts`, `shared-inbox.ts` and `trip.ts`).
- The guide shows the weather picture at 72 pt and the others at 48 pt.
- PNG files are made on the Mac; the Windows machine only uses the results.

## Risks and open questions
- **A1 — blocking for implementation:** G2 approval by Baran.
- **KI-15 — blocking for AC-24 on iPhone:** fixed on `fix/ios-text-size`.
- **A2 — non-blocking now:** needed only if both VoiceOver attempts in T-5 fail. Without an answer, FR-4 and AC-9 cannot be closed in that case.

**Problems found in requirements.md** (none stops the design)
1. The spinner in `trip-planner.tsx:272` also has no color; Impact lists only three spinners. Covered in T-9.
2. AC-3 does not list the old blue `#3c87f7`. Covered in T-2.
3. The design images have no field borders, but FR-19 and AC-34 need them. This should be added to the table "The pictures are wrong in these places".
4. AC-9 expects VoiceOver on map labels, which the library does not support directly (A2).
5. The destination dot (`#FFB84A`) has only 1.7:1 on a white card. It gets a darker outline (`lampIcon`, 7.4:1), and the field's label carries the meaning.
6. Outdated sentences: "Dependencies" says PR #11 is not in `main`, and "Conflicts" says Baran has not answered Q1 and Q2.

## Knowledge updates proposed
- `decisions.md`: the three entries under Decisions.
- `architecture.md`: `colors.ts`, `guide-pictures.ts`, the new components and hooks, the widget refresh.
- `testing.md`: contrast test, expected-texts fixture, and how to add a color.
- `known-issues.md`: Android map labels are not read by TalkBack (the list is); extend KI-2.
- README "Logo": how to make the PNG files from `assets/logo/`.

## Handoff notes
- Good moments for device checks: after T-4 (icon, splash), T-5 (map) and T-12 (widgets).
- Nothing was built, and no test, lint or typecheck was run for this design. Statements about library behavior come from reading the source; the device checks above confirm them.
