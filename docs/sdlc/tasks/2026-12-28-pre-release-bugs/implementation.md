# Implementation — 2026-12-28-pre-release-bugs
- Agent: mobile-developer · Stage: 5 Implementation · Status: complete
- Inputs read: requirements.md, design.md, AGENTS.md; the files changed below; `expo-widgets` layout registry script, metro config and Android storage code; live Photon and OSRM answers
- Date: 2026-12-28

## Summary
T-1 to T-5 are implemented. Nothing was run on a device or emulator; every manual AC is open.

**Widget cause (T-4):** the build step that embeds initial props (`layout-registry.metro.config.js`) resolves only relative and absolute imports. `@/lib/widget-data` became an empty module, so `EMPTY_WIDGET` was `undefined` and no `initialProps` were written. Running `build-layout-registry.mjs` on the old code bundled 5 modules without `initialProps`; with the relative import it bundles 10 with them, for Android and iOS.

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/lib/weather.ts` | missing precipitation, snowfall, gusts stay `null`; `isIncomplete`; `severityOf` returns `unknown` after the known values | T-5 |
| `src/lib/trip-text.ts`, `src/app/result.tsx` | details and summary say data is incomplete; forecast notice (`testID="forecast-notice"`) | T-5 |
| `src/lib/suggest.ts`, `src/components/suggest-button.tsx` | no departure that misses the target or knows less than the chosen one; "nothing better" texts; target kept after apply | T-1, T-5 |
| `src/lib/routing.ts` | `noRoad` above 25 km snap distance | T-2 |
| `src/lib/places.ts`, `src/components/place-input.tsx`, `src/app/index.tsx` | city before province, repeats dropped, region mark; `searchPlaces` returns `{ place, region }` | T-3 |
| `src/widgets/trip-widget.{android,ios}.tsx` | relative import; empty state inside the function | T-4 |
| `src/lib/strings.ts`, `src/lib/locales/*.ts` | new texts, guide step, widget "all good" in six languages | T-1, T-3, T-5 |

## Tests added or updated
All in `tests/pre-release.test.ts` (13 tests); no existing test changed.

| AC | Test name starts with |
| --- | --- |
| AC-1, AC-2 | "varisa gore: hedefi kacirtan", "varisa gore: zaten gec" |
| FR-1 | "oneri uygulaninca hedef", "oneri yoksa" |
| AC-4 | "OSRM: yola 25 km" |
| AC-6, AC-7, AC-9 | "arama: il", "arama: 1 km" |
| AC-10 | "widget: bos durum derlemeye", "widget: veri gelmese" |
| AC-11, AC-12, AC-13 | "eksik yagis", "eksik veri ayrintida", "eksik veri yuzunden" |
| AC-14 | "tahmin uyarilari" |

The 13 tests were run against `HEAD` sources (`git archive` into a scratch folder): all fail. The two search tests were also run with the old return shape adapted, and still fail on order and repeats. Guard assertions inside them (25 km or less, complete data) hold on both.

## Deviations from the plan
- After "Bu saati kullan" the form is in depart mode, so a second 💡 could offer a time past the target. The target is now remembered for the same route and applied time.
- A departure is also rejected if it has more points with any missing value, including ones rated caution or danger (AC-13).
- Two texts beyond FR-5: `result.partial` (summary for partly missing data, instead of "No forecast") and `planner.noneIncomplete` (depart mode with missing data, instead of "already the best weather").
- The widget files import `../lib/widget-data`, not `@/`, for the reason above.

## Checks run
`run-gates.ts`, commit `b38ffa4` on `fix/pre-release-bugs` plus uncommitted changes, 2026-12-28T20:45:27Z, node v26.15.0.

| Check | Result | Summary |
| --- | --- | --- |
| lint | PASS | no problems |
| typecheck | PASS | no errors |
| test | PASS | 105 tests: 105 pass, 0 fail (baseline 92) |

`expo-doctor`: 19/20; the failure is SDK package versions behind (dependencies unchanged). `expo export` succeeded for Android, iOS and web (JS bundles only, no native build).

## Platform notes
- **Android, iOS**: the widget fix needs a new native build. Check AC-10 on a fresh install before opening the app.
- **All**: check the longer "Read the forecast" guide step (the screen does not scroll) and the notice in all languages.

## Risks and open questions
- **non-blocking**: missing visibility is still treated as no problem (not in FR-5).
- **non-blocking**: after apply, the result screen shows no arrival target; a suggested time left to pass moves to the next quarter as any departure does. With traffic (Apple, Google) the travel time can differ at the new time.
- **non-blocking**: the 25 km check covers OSRM only.
- **non-blocking**: es, fr, hi, zh texts have no native review.
