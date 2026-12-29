# Implementation — 2026-12-28-pre-release-bugs
- Agent: mobile-developer · Stage: 5 Implementation · Status: complete
- Inputs read: requirements.md, design.md, AGENTS.md; the files changed below; `expo-widgets` layout registry script, metro config and Android storage code; live Photon and OSRM answers
- Date: 2026-12-28

## Summary
T-1 to T-5 are implemented; see "Rework 1" for the changes after review. Nothing was run on a device or emulator; every manual AC is open.

**Widget cause (T-4):** the build step that embeds initial props (`layout-registry.metro.config.js`) resolves only relative and absolute imports. `@/lib/widget-data` became an empty module, so `EMPTY_WIDGET` was `undefined` and no `initialProps` were written. Running `build-layout-registry.mjs` on the old code bundled 5 modules without `initialProps`; with the relative import it bundles 10 with them, for Android and iOS.

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/lib/weather.ts` | missing precipitation, snowfall, gusts stay `null`; `isIncomplete`; `severityOf` returns `unknown` after the known values | T-5 |
| `src/lib/trip-text.ts`, `src/app/result.tsx` | details and summary say data is incomplete; forecast notice (`testID="forecast-notice"`) | T-5 |
| `src/lib/suggest.ts`, `src/components/suggest-button.tsx` | no departure that misses the target or knows less than the chosen one; "nothing better" texts; target kept after apply | T-1, T-5 |
| `src/lib/routing.ts` | `noRoad` above 25 km snap distance | T-2 |
| `src/lib/places.ts`, `src/components/place-input.tsx`, `src/app/index.tsx` | city before the province it lies in, repeats dropped, region mark; `searchPlaces` returns `{ place, region }` | T-3 |
| `src/widgets/trip-widget.{android,ios}.tsx` | relative import; empty state inside the function | T-4 |
| `src/lib/strings.ts`, `src/lib/locales/*.ts` | new texts, guide step, widget "all good" in six languages | T-1, T-3, T-5 |

## Tests added or updated
All in `tests/pre-release.test.ts` (16 tests); no test that existed before this task changed.

| AC | Test name starts with |
| --- | --- |
| AC-1, AC-2 | "varisa gore: hedefi kacirtan", "varisa gore: zaten gec" |
| FR-1 | "oneri uygulaninca hedef", "oneri yoksa" |
| AC-4 | "OSRM: yola 25 km" |
| AC-6, AC-7, AC-9 | "arama: il", "arama: 1 km" |
| AC-10 | "widget: bos durum derlemeye", "widget: veri gelmese" |
| AC-11, AC-12, AC-13 | "eksik yagis", "eksik veri ayrintida", "eksik veri yuzunden" |
| AC-14 | "tahmin uyarilari" |

The 13 tests of the first version were run against `b38ffa4` sources (`git archive` into a scratch folder): all fail. The two search tests were also run with the old return shape adapted, and still fail on order and repeats. Guard assertions inside them (25 km or less, complete data) hold on both.

## Deviations from the plan
- After "Bu saati kullan" the form is in depart mode, so a second 💡 could offer a time past the target. The target is now remembered while the route and the selected time stay the same.
- A departure is also rejected if any point lacks a value that the chosen time has there (AC-13).
- One text beyond FR-5: `result.partial` (summary for partly missing data, instead of "No forecast").
- The widget files import `../lib/widget-data`, not `@/`, for the reason above.

## Rework 1
After review.md, on top of `823742b`.

| Finding | Change |
| --- | --- |
| MAJOR, state behind unrelated towns | `places.ts`: a region moves only behind a city with the same name, same country and `state` equal to the region's name |
| "Already the best weather" | `planner.none` now says no better departure was found within 3 hours, in six languages; `planner.noneIncomplete` removed |
| Gap moves to another point | `suggest.ts`: `knowsLess` compares point by point and value by value |
| Target lost after the applied time | `SuggestButton` gets the selected time from `index.tsx`; the target is matched against it, not the adjusted departure |

New or changed tests, all failing on `823742b`: "arama: Ingilizce cevapta" (also the only one that fails without the `ı` replacement), "arama: baska yerdeki", "eksik veri baska noktaya", "oneri uygulaninca hedef", "oneri yoksa". The Izmir fixture now has `state`.

With `lang=en`, a search for "Aydın" returns no city row (checked live), so the province stays first there.

## Rework 2
On top of `940fa4c`.

| Item | Change |
| --- | --- |
| Guide text cut off on a small screen at large text | `tutorial.tsx`: the middle part is a `ScrollView`, centred while it fits; header, dots and buttons stay outside it; a new step starts at the top; the live region is the same view as before |
| A result between province and city came first (Re-review 1) | `places.ts`: the city moves in front of its region, instead of the region moving behind the city. This replaces the order described under Rework 1 |

Two tests expected the old order and were corrected: the Izmir case in "arama: ayni adli sehir ilin onune gecer" (renamed from "arama: il, ayni adli sehrin arkasina gecer") and "arama: Ingilizce cevapta sehir \"Aydin\"". Both fail on `940fa4c`. The guide has no automated test; it needs a device.

## Rework 3
On top of `ab716e1`.

| Finding | Change |
| --- | --- |
| After apply, 💡 could offer a departure that arrives late: the limit `arriveBy - duration` used the travel time at the applied hour (arrive by 09:00, apply 04:30 at 1 h 30, 07:30 offered, real arrival 09:20) | `ArrivalTarget` also keeps the departure first calculated for the arrive-by trip (`latest`); `withArrivalTarget` puts it on the trip as `latestDeparture`, and `suggestDeparture` offers nothing later, through any chain of apply and search. The other limits and the rules for forgetting the target are unchanged |

`arrivalTarget` now takes the searched trip instead of `arriveBy` and returns null without a target; the one existing test call was adapted, its assertions are unchanged. New tests: "oneri uygulandiktan sonra ilk hesaplanan", "uygula, ara, uygula, ara". Both offer 07:30 on `ab716e1` (run with the old call signature).

Checks on `ab716e1` plus these changes, 2026-12-29, node v22.24.0: `npm run lint` no problems; `npm test` 110 tests, 110 pass; `npm run typecheck` fails in this checkout with two TS2882 CSS import errors because the generated `expo-env.d.ts` is missing, and `tsc --noEmit` passes on a scratch copy that has it. No export, `expo-doctor` or device run.

Remaining limit (non-blocking): travel times are not asked again for each offered time. An earlier departure normally does not arrive later than the first calculated one, but that departure is itself an estimate (one repeated query), so with traffic (Apple, Google) the arrival can be some minutes after the target.

## Checks run
`run-gates.ts`, commit `940fa4c` on `fix/pre-release-bugs` plus uncommitted changes, 2026-12-29T07:30:39Z, node v26.15.0.

| Check | Result | Summary |
| --- | --- | --- |
| lint | PASS | no problems |
| typecheck | PASS | no errors |
| test | PASS | 108 tests: 108 pass, 0 fail (baseline 92) |

`expo-doctor`: 19/20; the failure is SDK package versions behind (dependencies unchanged). `expo export` succeeded for Android and iOS (JS bundles only, no native build).

## Platform notes
- **Android, iOS**: the widget fix needs a new native build. Check AC-10 on a fresh install before opening the app.
- **Android, iOS**: check the guide on a small screen at the largest text size (middle part scrolls), and the notice in all languages. On iOS also check that swipe-down still closes the guide, from the header and from the scrolling part.

## Risks and open questions
- **non-blocking**: missing visibility is still treated as no problem (not in FR-5).
- **non-blocking**: after apply, the result screen shows no arrival target; a suggested time left to pass moves to the next quarter as any departure does, and only 💡 still knows the target. With traffic (Apple, Google) the travel time can differ at the new time.
- **non-blocking**: the 25 km check covers OSRM only.
- **non-blocking**: es, fr, hi, zh texts have no native review.
