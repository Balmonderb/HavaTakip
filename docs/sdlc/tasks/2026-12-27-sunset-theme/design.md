# Design and plan — 2026-12-27-sunset-theme
- Agent: mobile-architect · Stage: 3–4 Design and plan · Status: complete
- Inputs read: task.md, requirements.md, `reference/` (images and SVGs), AGENTS.md, workflow §4, docs/knowledge/{architecture,testing,decisions,known-issues}.md, the affected files in `src/`, `app.json`, `app.config.js` and `tests/`; `preview/sunset-theme` (8c097bd), `origin/fix/language-menu-voiceover` (PR #13), `origin/privacy-policy` (PR #10); installed source of expo-widgets 58.0.33, react-native-maps 1.29.11, expo-splash-screen, react-native 0.88.2, react-native-web; Expo SDK 58 docs for [splash screen](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/), [app config](https://docs.expo.dev/versions/v58.0.0/config/app/) and [widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- Also read for the revision: `main` at `67e5089`; `origin/feature/three-languages` (PR #16); `origin/feature/privacy-policy-pages` at `1efd8cb` and its design; requirements.md, sixth revision
- Date: 2026-12-28, updated 2026-12-29, revised 2026-12-29

## Revision 2026-12-29
You both approved this design at `4b933aa`. The solution and the 13 tasks stay. Only row 1 needs an answer: balmonderb said yes, Baran is asked.

| # | What changed | Why | Your approval? |
| --- | --- | --- | --- |
| 1 | Map labels show `?` after the temperature when the forecast is incomplete (section 3, T-5) | New state from PR #14; without a sign only the border color shows it | **Yes: Q13** |
| 2 | Widget redraw: `refreshTripWidget()` only redraws. Once the privacy work is merged, it runs in the queue of `use-widget-trip.ts` (section 5, T-12) | On that branch, only this file may call `update.ts` | No |
| 3 | New section "Working with the privacy task": what the second task does, in either order | That task now has code | No |
| 4 | 3 languages; expected texts come from `67e5089`; all code tasks wait for PR #16 | D-013, PR #14 | No |
| 5 | On iPhone the text size stays in the marker's `key`; "?" button and open lamp may grow with the text | PR #15, KI-13 | No |
| 6 | Kept from PR #14: guide scrolling and safety sentences, forecast notice, "Bölge" mark, saved arrival target, built-in empty widget | New code that these tasks touch | No |
| 7 | T-5, T-8 and T-12 own more files. T-12 now also depends on T-8, because both may change `tests/pre-release.test.ts` | AC-25 | No |
| 8 | The search hook gets the language as an argument | The hook test setup cannot load `use-language.tsx` | No |
| 9 | Steps for AC-36 and AC-40 | Without the note `widget-trip`, the privacy version empties the widget once | No |
| 10 | Settled questions (A1 to A4, KI-15) and outdated text removed | Outdated | No |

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
| Q13 | How does a map label show an incomplete forecast: (a) `?` after the temperature, (b) the question-mark icon instead of the weather icon, (c) only the gray border, as today? | (a). It keeps the known weather and needs no new art. (c) goes against FR-3. **balmonderb: (a), and widget rows as today; Baran: open** | T-5 (map) |

Settled: both approved the design (A1), and both accept that the list alone gives the information if VoiceOver cannot read the iPhone map labels (A2). The guide uses smaller pictures (A3).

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
- **`SeverityIcon`** (inside `icon.tsx`): `good → check`, `caution → warn`, `danger → stop`, `unknown → nothing`. For no forecast the question-mark weather icon already says it; for an incomplete one the row says "veri eksik".
- **`weatherIcon(weather)`** (`weather.ts`) takes its name from `describe(weather).text` and adds `Night` for the three icons that have a night version. The preview repeats the whole chain of code ranges, which could drift from `describe()`. AC-6 then holds by construction.
- Icons are never read aloud themselves; the row or button has the label.

### 3. Map
**One label for all platforms:** new `src/components/map-label.tsx` shows weather icon, temperature and warning symbol. It uses `ThemedText`, which already has the D-012 text key.

**Sign on the label (FR-3).** `unknown` now covers two cases: no forecast (`weather === null`) and an incomplete one. New `mapSign(point)` in `markers.ts` returns:

| Point | Weather icon | Sign |
| --- | --- | --- |
| Good | normal | none |
| Caution / danger, also with incomplete data | normal | `warn` / `stop` |
| No forecast | question mark | none |
| Incomplete forecast (`unknown` with weather) | normal | `?` after the temperature |

If you choose otherwise in Q13: with (b), such a label gets the question-mark icon and no `?`; with (c), it gets no sign, and FR-3 and AC-8 must change first. Either way only `mapSign`, `map-label.tsx` and their test change. List, spoken text, order and widgets stay the same.

**iPhone.** A marker there grows with its content but never shrinks (D-012). So the text size stays in the marker's `key`, and the label keeps the same outer size when it is selected: the thicker border takes its space from the padding.

**Android.** The marker is a bitmap. The library redraws it when an image loads only if that image is a direct child of the marker (`MapMarker.java`, `hackToHandleDraweeLifecycle`); ours are nested. So:
- each icon's `onLoad` calls `redraw()` on its marker. On Android this sets the bitmap again; on iOS it does nothing;
- `fadeDuration={0}` prevents a half-faded picture in the bitmap;
- on Android the marker `key` contains the color scheme, so a theme change rebuilds it. On iPhone it contains the text size, as today.

**Order (FR-3):** new `markerLayer(severity, selected)` in `markers.ts` returns 1 to 4 from the existing `RANK` (good, no or incomplete forecast, caution, danger), and 5 for the selected label. Native uses it as `zIndex`. Web uses it × 10,000, because Leaflet adds the vertical position to the offset.

On iPhone, a later `zIndex` change updates the layer but not MapKit's `zPriority` (`AIRMapMarker.m:147-148,405`). If a label selected from the list does not come to the front, add the selected state to the marker `key`.

**Screen readers (FR-4)**

| Platform | What the source shows | Design |
| --- | --- | --- |
| iPhone | The inner marker view is an accessibility element (`AIRMapMarkerManager.m:30`), so its children are hidden, and our label is not copied to it. Today's label probably does not work either | Try in this order in T-5: (1) today's `accessibilityLabel`; (2) `title` plus an empty `<Callout tooltip>`, so that no bubble shows. If neither works, use A2 |
| Android | The label is stored only as a tag. `title` would open a bubble on tap | Not spoken on the map. The list gives the same information. FR-4 allows this |
| Web | Leaflet writes `title` on the marker | `title` contains weather and severity |

`spokenWeather` also adds "veri eksik" whenever weather exists but `isIncomplete` is true. `spokenPoint` gets it from `details()` and must not say it twice.

**Provider logo (FR-12).** `mapPadding.bottom = SheetOverlap` moves the Apple and Google texts up; the preview screenshot shows this working on the iPhone simulator. On Android the library adds `edgePadding` on top of `mapPadding`, so the preview's extra 22 in `EDGE_PADDING` is not copied. On web, the attribution control gets a bottom margin of `SheetOverlap`.

**Web map.** Each marker becomes a small React component that gives Leaflet an empty element and draws `MapLabel` into it with `createPortal` (`react-dom` is already a dependency). Phone and web then show the same label, and no icon addresses are pasted into an HTML string.

### 4. Screens
- **Result:** `tripStats(trip, t)` in `trip-text.ts` returns `{ departs, duration, distance, arrival }`. `tripTimes`, `arrivalNote` and `summarize` are not touched, because the shared text uses them. The summary stays a plain `ThemedText`, and the forecast notice stays below it with its `testID`.
- **Three boxes:** `flexWrap: 'wrap'`, `flexGrow: 1`, `minWidth: '30%'`, no `numberOfLines`. With large text a box moves to the next line instead of cutting text off.
- **List rows:** a point with an incomplete forecast has its normal weather icon, no check mark, and "veri eksik" in the details. `spokenPoint(point, t)` builds the full label (time, distance, severity, temperature, weather, details). An explicit label on the row is the same on VoiceOver and TalkBack.
- **List over map:** a wrapper `View` with `marginTop: -SheetOverlap`, rounded top corners and `overflow: 'hidden'`. Rounding the `FlatList` itself, as in the preview, may not clip its content on Android.
- **Search (FR-19, Q11):** the search moves from `PlaceInput` to a new hook `usePlaceSearch(field, language)`. The language is an argument because `tests/render-hook.ts` resolves `@/` paths only to `.ts` files, and `use-language` is `.tsx`. A new `PlaceResults` card below the form shows its result. `splitPlaceName(name)` makes the two lines. A result with `region` also shows "Bölge" as text (`testID="place-region"` stays), so screen readers read it with the row.
- **Which field the card follows:** `searchTarget(last, origin, destination)` in `places.ts` picks the field typed in last. When that field has a picked place, it falls back to the other field if that one has none. Without this, someone who types a start, moves on and picks a destination would have to type the start again.
- **Destination dot:** `#FFB84A` has only 1.7:1 on a white card. It gets a `lampIcon` outline, and the field's label carries the meaning.
- **Error box:** `ErrorBox` replaces the preview's `Banner`. It serves only the form error (octagon, `errorSoft`, alert role).
- **Lamp (FR-9):** card and button share one bottom-aligned column, so the card moves up when large text makes the button taller. `minHeight` replaces the fixed height, and the label loses `numberOfLines={1}`, so it wraps instead of being shortened. At the largest sizes, card and button together can be taller than the screen: the column is then limited to the space below the header and scrolls. When closed it is only as wide as the lamp, so it never blocks the form or the feedback button. Label and help line show exactly when `shown` is not null. The label for screen readers stays on the button. The search logic is not touched: `selectedDeparture`, `check`, `apply` and the saved arrival target (`applied`). `SuggestButton` must stay mounted and must not get a `key`, or the target is lost.
- **Guide:** the `icon` field is removed from the texts. New `src/lib/guide-pictures.ts` lists one picture per step: weather, pin, map, clock, lamp, severity, chat. "Severity" shows check, triangle and octagon together, so the step explains the symbols. A test compares its length with the steps in every language, and `tests/pre-release.test.ts:344` finds the "Read the forecast" step by the position of `severity` in this list instead of by 🟢. That step keeps its safety sentences and stays one paragraph, because the test pattern does not match across line breaks. The scrolling from PR #14 stays, with the picture inside the scroll area.
- **Touch areas (NFR-3):** the segments and day chips in `trip-planner.tsx` grow from 40 to 44, the header buttons from 36 to 44. For the "?" button these are minimums (`minWidth`, `minHeight`), so it grows with large text and is not cut off (KI-13).
- **D-012:** existing `key` and `onShow` lines are not edited, and no new modal is added. Text on screens uses `ThemedText` on both platforms.

### 5. Widgets
- **Symbols:** `⚠️` (triangle) and `🛑` (octagon) before the time of a caution or danger row, in the Android and the medium iPhone widget. The time line is small text, so the symbol should fit the 60 dp Android column. The small iPhone widget has no severity per row; its status line names the severity. An incomplete forecast gets no symbol there, as today.
- **The symbol is chosen in the widget body from `row.severity`, not sent as new data.** After an app update the widget still holds the trip saved by the old version, which would not have a new field. `TripWidgetProps` stays unchanged, and so do both dates (FR-21).
- **iPhone:** the background changes from the system color to the card color, and the texts without a color today (title, small rows, icon) get the text color. `PlatformColor` is no longer needed. The library evaluates the layout with the current color scheme, so it should follow the phone by itself (AC-36 checks this).
- **Kept from PR #14:** the relative import of `widget-data` and the empty state inside the function. With an `@/` import, a widget would have no data before the app is first opened. The empty state gets its colors from the same two literals.
- **Tests:** the functions planned here are all in `WIDGET_GLOBALS` (`tests/pre-release.test.ts:364`). Add a name there only if a new one is needed.
- **Refresh (FR-22):** new `refreshTripWidget()` in `update.ts` loads the widget module, which stores the new layout, and calls `reload()`, which redraws the saved trip. A new hook `useWidgetRefresh()` in `_layout.tsx` calls it on start and when the color scheme changes; on Android also when the app comes to the foreground. Expo Go is skipped as today. The web version does nothing.
- **It cannot bring back a trip.** `refreshTripWidget()` never calls `updateTimeline` or `updateSnapshot`. Loading the module writes only the layout and the empty state (`WidgetObject.swift`, `WidgetObject.kt`). The trip is read when the widget is drawn, and Android draws one update at a time (`ExpoWidgetsPeekWidget.kt`, `WidgetsUpdater.kt`). So a redraw before or after a clear ends with the cleared state.
- **Who calls it:**

| | `useWidgetRefresh()` calls |
| --- | --- |
| Privacy work not merged | `refreshTripWidget()` from `update.ts` |
| Privacy work merged | new `redrawWidget()` in `use-widget-trip.ts`, which is `enqueue(refreshTripWidget)` |

  The queue is not what protects the clear. It keeps `use-widget-trip.ts` the only caller of `update.ts` and puts the redraw after the first read of the note. If the note is missing, the widget is emptied first and then drawn empty.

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
| Widget refresh | Call it directly from `_layout.tsx` even after the privacy work | Safe too, but breaks that task's rule of one caller for `update.ts` |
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
mapSign(point: TripPoint): 'warn' | 'stop' | '?' | null   // T-5
tripStats(trip: Trip, t: Strings): { departs: string; duration: string; distance: string; arrival: string }
spokenPoint(point: TripPoint, t: Strings): string      // list row
spokenWeather(point: TripPoint, t: Strings): string    // map label
splitPlaceName(name: string): { title: string; detail: string }
searchTarget(last: End, origin: PlaceField, destination: PlaceField): End   // End = 'origin' | 'destination'
```

`PlaceField` moves from `place-input.tsx` to `places.ts`, so that `searchTarget` stays free of React Native.

## Working with the privacy task
`feature/privacy-policy-pages` has its logic only. Its button, dialog, link, line about place searches and texts are planned, not built. Either task can land first. The second one merges `main` and does this:

| Part | Second one does |
| --- | --- |
| `update.ts`, `update.web.ts` | keep `updateTripWidget`, `clearTripWidget` (with their return values) and `refreshTripWidget` |
| `use-widget-trip.ts`, `use-widget-refresh.ts` | add `redrawWidget()` and call it from the hook. Add `refreshTripWidget` to `tests/fake-async-storage.ts`, and a test in `tests/use-widget-trip.test.ts`: a redraw after a clear leaves the widget empty and the note `'0'` |
| `result.tsx` | keep `widgetClears()` and `showTripOnWidget(…, clears)` in the new layout |
| `index.tsx` | put "Clear history" beside the "Recent searches" heading (or beside the line for a widget-only trip), and the link and the search line in the new layout |
| Dialog, link, error messages | theme colors, `ThemedText`, and the modal rules of NFR-2 |
| `button.tsx` | keep icon and `destructive`. A filled "Clear" button uses `onAccent` on `error`; add this pair to the contrast test |
| `strings.ts`, `es.ts` | keep both sets of texts |
| Checks | the cleared case of AC-40 |

If the privacy task lands first, this work belongs to T-6 (button), T-9 (Plan screen, dialog, link), T-11 (result) and T-12 (widget), and those tasks also own the files named here.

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
Proposed for `docs/knowledge/decisions.md` in the documentation stage:
- **Theme B and "Ufuktaki yol".** Colors live in `src/lib/colors.ts`; a new color must be added to the contrast test. Severity is always color plus symbol. Language codes replace flags, and drawn icons replace 💡 and 💬 (both replace the UX spec).
- **Drawn icons on screens, emoji in widgets and shared text.** Reason: widgets cannot load images from the app bundle, and shared text is plain text.
- **Widgets are redrawn when the app opens.** Consequence: until then, a widget may show the old colors. A redraw never writes a trip. Widget layouts must accept data saved by an older version.

## Implementation Plan
**Before T-1:** PR #16 is merged, and `main` is merged into this branch.

One developer, one commit per task, in the order listed. Every task ends with lint, typecheck and `npm test`. "Files" are the only files a task may create or change; two tasks share a file only when one depends on the other, directly or through other tasks.

| Task | Description | Files (owned) | Depends on | Parallel? | Verifies | Size |
| --- | --- | --- | --- | --- | --- | --- |
| **T-1** | Save the expected texts before any text code changes. Run the code of `67e5089` (from `git archive`, in a temp folder) with a fixed time zone, in tr, en and es: shared text, summary and widget data for the trips in AC-10, AC-28 and AC-35, including points with an incomplete forecast | `tests/fixtures/expected-texts.json`, `tests/expected-texts.test.ts` | – | no, first | AC-10, AC-28, AC-35 (auto) | S |
| **T-2** | New colors, contrast test, temporary `SeverityColors` alias, unused link types removed | `src/lib/colors.ts`, `src/constants/theme.ts`, `src/components/themed-text.tsx`, `tests/colors.test.ts` | T-1 | no | AC-1, AC-2 (auto) | S |
| **T-3** | New functions (see Key Boundaries) except `mapSign`, and new texts in tr, en and es: departure line, box titles, lamp help line (Q7: "better weather"), spoken severity. Only additions | `src/lib/{weather,markers,trip-text,places,strings}.ts`, `src/lib/locales/es.ts`, `src/components/place-input.tsx` (type import only), `src/app/index.tsx` (type import only), `tests/theme-logic.test.ts` | T-2 | with T-4 | AC-7, AC-14, AC-33 (auto); parts of AC-6, AC-18 | M |
| **T-4** | App icon, adaptive layers, splash, favicon, header logo, opening screen; then a native build on both platforms and the splash measurement | `app.json`, `assets/logo/*`, `assets/images/{icon,logo,splash-icon,favicon,android-icon-*}.png`, `src/components/opening-screen.tsx`, `tests/app-icon.test.ts` | T-2 | with T-3 | AC-21 (auto); AC-22, AC-23, AC-38, opening screen in AC-30 (manual) | M |
| **T-5** | Icon files and components, map label with `mapSign` (needs the answer to Q13), both maps. **Early because it has the most unknowns.** Includes the VoiceOver trial and the Android marker check; report if either fails; for VoiceOver, A2 then applies | `assets/images/{ui,weather}/*`, `src/components/{icon,weather-icon,map-label,route-map,route-map.web}.tsx`, `src/lib/markers.ts`, `tests/icons.test.ts`, `tests/theme-logic.test.ts` | T-3 | no | AC-6 (auto); map part of AC-5, AC-8, AC-9, AC-17, AC-33 (manual) | L |
| **T-6** | Shared parts: card, error box, button with icon and `onAccent` text | `src/components/{card,error-box,button}.tsx` | T-5 | no | part of AC-4 | S |
| **T-7** | Header and language menu: codes, no flags, drawn icons, 44-point buttons. `flag` is removed from the language list, and the flag test with it (allowed by AC-25). The "?" button grows with the text. Keep PR #13's structure, with the backdrop beside the menu, and PR #16's fix for large text: the menu's `maxWidth`, one line per name, and no `flex: 1` on `menuName` | `src/components/app-header.tsx`, `src/lib/strings.ts`, `tests/features.test.ts` | T-6 | no | AC-11, header in AC-24, AC-26, AC-27 (manual) | S |
| **T-8** | Guide pictures and texts, feedback window. The `icon` line of the guide test and the way `pre-release.test.ts` finds the forecast step change (allowed by AC-25); every check stays. Pictures at the smaller sizes (A3) | `src/components/{tutorial,feedback-button}.tsx`, `src/lib/{guide-pictures,strings}.ts`, `src/lib/locales/es.ts`, `tests/features.test.ts`, `tests/pre-release.test.ts` | T-7 | no | AC-18 (auto); AC-19, AC-31 (manual) | M |
| **T-9** | Plan screen: form card with bordered fields, results card with the "Bölge" mark, error box, recent trips, link card, time planner, share spinner | `src/app/{index,handle-share}.tsx`, `src/components/{place-input,place-results,trip-planner}.tsx`, `src/hooks/use-place-search.ts`, `tests/use-place-search.test.ts` | T-6 | no | search hook (auto); AC-34, Plan in AC-4 and AC-24 (manual) | L |
| **T-10** | Round lamp button with label and help line; scrolls at very large text sizes. No change to the search logic | `src/components/suggest-button.tsx` | T-9 | no | AC-12, AC-13, AC-39 (manual) | S |
| **T-11** | Result screen: boxes, note, plain summary, forecast notice, list rows, overlap. Removes the `SeverityColors` alias | `src/app/result.tsx`, `src/constants/theme.ts` | T-6 | no | list part of AC-8 and AC-9; AC-17, AC-29, AC-32, Result in AC-4, AC-24 and AC-26 (manual) | M |
| **T-12** | Widgets: colors, symbols, refresh. The refresh redraws what the widget holds and never writes a trip, so an empty or cleared widget stays empty | `src/widgets/*`, `src/hooks/use-widget-refresh.ts`, `src/app/_layout.tsx`, `tests/widget-colors.test.ts`, `tests/use-widget-refresh.test.ts`; `tests/pre-release.test.ts` only if `WIDGET_GLOBALS` needs a name | T-2, T-8 | could run beside T-9 to T-11, but one developer does it here | widget colors in AC-3, when the refresh runs (auto); AC-20, AC-35, AC-36, AC-40 (manual) | M |
| **T-13** | Closing: search for old colors, web export, full gates, check that `package.json` is unchanged | `tests/colors.test.ts` | all | no | AC-3, AC-25 (auto); AC-37 (command) | S |

QA then runs the checks that cover all screens: AC-4, AC-5, AC-24, AC-27 and AC-30. All 38 active criteria are covered (AC-1 to AC-40 without the removed AC-15 and AC-16). The docs stage updates the README sections named in the requirements and `docs/knowledge/`.

**Steps for AC-36 and AC-40** (both phones)
1. Build the "blue" version from the `main` that this branch is based on. If the theme version contains the privacy work, this one must contain it too.
2. Install it, plan a trip for tomorrow and put the widget on the home screen. (On iPhone the widget empties itself 1 hour after arrival.) Take a screenshot.
3. Install the theme version over it, without uninstalling. Open only the Plan screen: opening a result writes the widget again and would hide a failure.
4. Compare with the screenshot: new colors, same trip, forecast and date.
5. Android: go to the home screen, switch light/dark, open the app again and compare. iPhone: switch without opening the app.
6. AC-40: repeat with a widget that never had a trip, and after "Clear history" if it exists. Also look at the widget after a clean install, before the app is first opened.

If the blue version lacks the note `widget-trip` and the new one uses it, the widget is emptied once. That is intended, not a failure. Use a clean Android build: Gradle does not notice changed widget files.

**From the preview (8c097bd):** reuse the weather and button icons, color values, `Icon`, `WeatherIcon`, `Card`, `tripStats`, the box titles and most styles. Do not reuse `Banner`, `worstPoint`, the app icon files, the search layout, the picked-place check mark, the copied weather code chain or the "drier" help texts. The preview is older than PR #11, #14 and #15, so take pieces by hand and do not merge or cherry-pick it.

## Risks
- **Android marker icons:** `redraw()` is based on the library source and was not run. If icons still stay blank, report before trying anything larger.
- **Empty `Callout` on iPhone:** it may change how selecting a marker works. Check tap, selection and order together.
- **Widget symbols** are emoji, so their color does not follow the theme. Their shape carries the meaning.
- **Widget colors on Android** depend on the app context knowing the new mode when the app returns to the front. Check exactly this case (AC-36).
- **Scrolling lamp column:** not tried. Check that the form beside the closed lamp still reacts to touch.
- **Large text:** the lamp button, the three boxes and the map labels are the new places where text could be cut off.
- **Silent text changes:** T-1 must come first; otherwise AC-10 and AC-28 compare new code with itself.

## Assumptions
- PR #16 changes no Turkish, English or Spanish text (checked in its diff), so expected texts from `67e5089` stay valid after it.
- The guide shows the weather picture at 72 pt and the others at 48 pt.
- PNG files are made on the Mac; the Windows machine only uses the results.

## Risks and open questions
- **Q13 — blocking for T-5 only:** the sign on the map label. The recommendation is built if there is no answer by then.
- **PR #16 — blocking for the first code task:** it must be merged. Its Android check of the language menu (KI-17) is still open; AC-11 checks the menu again.
- **Order with the privacy task — non-blocking:** both orders are covered above.

## Knowledge updates proposed
- `decisions.md`: the three entries under Decisions.
- `architecture.md`: `colors.ts`, `guide-pictures.ts`, the new components and hooks, the widget refresh.
- `testing.md`: contrast test, expected-texts fixture, and how to add a color.
- `known-issues.md`: Android map labels are not read by TalkBack (the list is); extend KI-2; remove the "?" button and the lamp label from KI-13 once AC-24 has passed.
- README "Logo": how to make the PNG files from `assets/logo/`.

## Handoff notes
- Good moments for device checks: after T-4 (icon, splash), T-5 (map) and T-12 (widgets).
- task.md, "Overlap with PR #10", is outdated.
- Nothing was built, and no test, lint or typecheck was run for this design. Statements about library behavior come from reading the source; the device checks above confirm them.
