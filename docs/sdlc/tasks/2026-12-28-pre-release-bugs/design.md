# Design — 2026-12-28-pre-release-bugs
- Agent: manager (task.md decision 1) · Stage: 3–4 Design and plan · Status: complete
- Inputs read: requirements.md and the files listed there, `node_modules/expo-widgets` (layout registry)
- Date: 2026-12-28

## Approach
Small changes where each bug starts, in `src/lib/` as far as possible so that tests cover them (AGENTS.md platform rule 1). No new module, dependency or setting.

| Task | Files | Design | Verify |
| --- | --- | --- | --- |
| T-1 Late arrival | `src/lib/suggest.ts`, `src/components/suggest-button.tsx`, strings | `suggestDeparture` limits candidates to `arriveBy - duration` when `trip.arriveBy` is set, and returns null when `trip.late`. The limit belongs there, not in the component, so no caller can forget it. New text for "nothing better" when the form is in arrive-by mode | AC-1 to AC-3, AC-13 |
| T-2 Impossible routes | `src/lib/routing.ts` | `osrmRoute` reads `waypoints[].distance` and throws `UserError('noRoad')` above a named constant of 25 km | AC-4, AC-5 |
| T-3 Wrong place | `src/lib/places.ts`, `src/components/place-input.tsx`, strings | In `searchPlaces`: move a `state` result behind the first city-like result of the same name in that state (same country, and the city's `state` is the region's name), then drop repeats. The region mark travels beside the place, not inside `name`, and is not passed on when a place is picked | AC-6 to AC-9 |
| T-4 Widget | `src/widgets/trip-widget.android.tsx`, `src/widgets/trip-widget.ios.tsx` | Find out first why the initial props do not arrive: `expo-widgets` has a build step (`scripts/build-layout-registry.mjs`) that should embed them. In any case the widget function handles missing props itself. Only the function body reaches the widget, so the fallback texts must be inside it | AC-10 |
| T-5 Missing data and notice | `src/lib/{weather,trip-text,widget-data,suggest}.ts`, `src/app/result.tsx`, strings | `Weather` keeps `null` for missing precipitation, snowfall and gusts. `severityOf` checks known values first, then returns "unknown". Texts as in FR-5 | AC-11 to AC-14 |

Order: T-5 before T-1, because both touch `suggest.ts`. One developer, one call.

## Alternatives
- **Late arrival:** warn instead of leaving the time out. Rejected: the user has said when they must arrive.
- **Impossible routes:** compare the route length with the straight line. Rejected: OSRM reports the shift directly.
- **Wrong place:** ask Photon for cities only. Rejected: it would hide streets and places.
- **Safety notice:** a dialog at first start. Rejected for now: the guide already opens there, and a line beside the summary is seen on every trip.

## Security, privacy and platforms
No new request or data. The same `src/lib` code runs on iOS, Android and web. The widget change needs a new native build on both platforms.
