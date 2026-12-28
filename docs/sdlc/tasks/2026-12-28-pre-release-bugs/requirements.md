# Requirements — 2026-12-28-pre-release-bugs
- Agent: manager (task.md decision 1) · Stage: 2 Requirements · Status: complete
- Inputs read: task.md, AGENTS.md, decisions.md, known-issues.md, `src/lib/{suggest,departure,trip,routing,places,weather,widget-data,trip-text,strings}.ts`, `src/components/{suggest-button,place-input,tutorial}.tsx`, `src/app/{index,result}.tsx`, `src/widgets/*`, live answers from OSRM and Photon
- Date: 2026-12-28

## Current behavior and evidence
1. **Late arrival.** `suggestDeparture` tries ±3 h around the departure and never looks at `trip.arriveBy`. Seen on the emulator: arrive by 23:15 means leaving at 18:32; the app offered 19:00, which arrives at 23:42.
2. **Impossible routes.** OSRM always moves a point to a road it can reach, however far away. New York to Ankara: `waypoints[0].distance` = 5,534,803 m, the start moved to Portugal, "4580 km, 47 h". `osrmRoute` does not read this field.
3. **Wrong place.** Photon returns the province before the city for "Manisa" (`type: state`, 28.0566, 38.8574; the city is at 27.4334, 38.6126) and, with `lang=en`, for "Izmir". Both rows look the same. Some searches return identical rows. Links that hold only a place name silently use the first result (`locate` in `index.tsx`).
4. **Widget.** Added before the first trip, it shows "Cannot read property 'slice' of undefined" (emulator, also after clearing the app's data).
5. **Safety.** `weatherAt` turns missing precipitation, snowfall and gusts into 0, so a gap can be rated "good". The widget says "Route looks clear" / "Yol açık görünüyor". Nothing in the app says a forecast can be wrong.

## Functional requirements
- **FR-1** For an arrive-by trip, only departures that still arrive by the chosen time are suggested. If the target can no longer be met, nothing is suggested. When nothing better fits, the message says so without claiming that the chosen time has the best weather.
- **FR-2** An OSRM route is refused with the existing "no drivable road" message if any stop lies more than 25 km from the road OSRM used.
- **FR-3** A province or state is never listed before the city of the same name that lies in it (changed after review: before, any city of that name counted, which put "California" behind a garden in Barcelona). Otherwise the order of the service stays. A province or state is marked as a region in the list, in the app's language. Repeated rows for the same place appear once. Links with place names use the same order.
- **FR-4** A widget without trip data shows its empty state ("Plan a trip"), on Android and iOS, also if the app was never opened.
- **FR-5** Missing data is never shown as good weather:
  - a point with missing precipitation, snowfall or gusts is "unknown", unless its known values already mean caution or danger;
  - such a point says that data is incomplete, and does not show the missing values as 0;
  - a departure is not suggested if it has more unknown points than the chosen one.

  And the app says what a forecast is:
  - a short notice near the summary on the forecast screen: en "Forecasts can be wrong. Check official weather and road warnings before you leave.", tr "Tahminler yanılabilir. Yola çıkmadan önce resmî hava ve yol uyarılarına bakın.";
  - the guide's "Read the forecast" step adds that the app does not know about ice, accidents or closed roads, and that it must not be used while driving;
  - the widget speaks about the weather, not the road: en "No significant weather", tr "Önemli hava olayı yok".

## Out of scope
The rating thresholds (for example a dry road at -8 °C), units, the look of the widgets, stop names in the forecast list, credits and legal pages. They are in the readiness list.

## Acceptance criteria
| ID | Given / When / Then | Verify | Covers |
| --- | --- | --- | --- |
| AC-1 | Given an arrive-by trip with better weather only later, when a departure is suggested, then departure + travel time is never after the target; earlier departures with better weather are still found | auto | FR-1 |
| AC-2 | Given an arrive-by trip that is already late, then nothing is suggested | auto | FR-1 |
| AC-3 | Given Istanbul to Ankara, arrive by a time where a later departure has better weather, when 💡 is tapped, then no late departure is offered, and the "nothing better" text mentions arriving on time | manual-android, manual-ios | FR-1 |
| AC-4 | Given an OSRM answer with a stop more than 25 km from its road (first, middle or last), then the error is `noRoad`; at 25 km or less, or without `waypoints`, the route is used | auto | FR-2 |
| AC-5 | Given a shared link from 40.7128,-74.0060 to 39.9334,32.8597, when planned on Android, then "No drivable road" is shown | manual-android | FR-2 |
| AC-6 | Given Photon answers with a province before the city of the same name in that province (Manisa, Izmir), then the city comes first and all other results keep their order; a state without such a city stays where it was (California, Ohio, Washington) | auto | FR-3 |
| AC-7 | Given two results with the same text within 1 km, then one remains; the same text farther apart stays twice | auto | FR-3 |
| AC-8 | Given "Manisa" typed in each of tr and en, then the first suggestion is the city, and the province is marked as a region | manual-android | FR-3 |
| AC-9 | Given a region is picked, then its mark is not part of the trip title, the recent searches or the share text | auto or review | FR-3 |
| AC-10 | Given a fresh install without any trip, when the widget is added, then it shows "HavaTakip" and "Plan a trip" and no error; after a planned trip it shows the trip | manual-android, manual-ios | FR-4 |
| AC-11 | Given a missing precipitation, snowfall or gust value, then the point is "unknown", or "caution"/"danger" if the known values say so; with all values present, ratings are unchanged | auto | FR-5 |
| AC-12 | Given such a point, then its details leave out missing values and say that data is incomplete, and neither the summary, the shared text nor the widget says all is good | auto | FR-5 |
| AC-13 | Given a departure whose better score comes from missing data, then it is not suggested | auto | FR-5 |
| AC-14 | Given the forecast screen, the guide and the widget, then the texts of FR-5 are shown in the chosen language, are not cut off at normal text size, and exist in all 6 languages | auto (keys), manual-android, manual-ios | FR-5 |
| AC-15 | Given the whole change, then lint, typecheck and all tests pass, and no existing test is weakened | auto | all |

## Impact
`src/lib/{suggest,routing,places,weather,trip-text,widget-data,strings}.ts`, `src/lib/locales/*.ts`, `src/components/{suggest-button,place-input}.tsx`, `src/app/result.tsx`, `src/widgets/trip-widget.*.tsx`, tests. No storage format, permission, service or `app.json` change.

## Conflicts with existing decisions or docs
None. FR-2 and FR-3 keep D-001 and D-003.

## Risks and open questions
- 25 km is a judgement. Measured on 2026-12-28: middle of Lake Van 11 km, mountain areas 4 to 5 km, Black Sea 139 km, New York 5,535 km.
- On iPhone, travel time depends on traffic at the departure time. A suggested departure can therefore still shift by some minutes after it is applied.
