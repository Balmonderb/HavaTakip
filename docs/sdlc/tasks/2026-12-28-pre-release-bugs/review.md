# Review — 2026-12-28-pre-release-bugs
- Agent: architect, as independent reviewer (task.md decision 1) · Stage: 7 Review · Status: complete
- Inputs read: `git diff b38ffa4..823742b`; requirements.md, design.md, then implementation.md and task.md; the callers and readers of the changed functions; installed `expo-widgets` (registry script, metro configs, iOS and Android widget code); live answers from Photon (9 searches) and Open-Meteo (1 request)
- Date: 2026-12-28

## Summary
Four of the five fixes do what they should, and complete weather data is rated as before. The place search fix goes too far: it also moves a state behind a town of the same name elsewhere in the world, so a wrong place can now come first where the right one did before.

## Verdict
APPROVE after re-review 2 at `a17e977` (no open finding, see the end of this file).

First review at `823742b`: CHANGES REQUIRED, "A state is moved behind unrelated towns of the same name". The sections up to "Handoff notes" describe that commit.

## Blockers
None

## Detailed Findings

**[MAJOR] src/lib/places.ts:45 - A state is moved behind unrelated towns of the same name**
Problem: `citiesFirst` compares only the name, and `isCity` includes towns and villages. The region goes behind the match and so also behind everything in between. Live answers through `searchPlaces(…, 'en')` on 2026-12-28:

| Search | First before the change | First now | The state is now |
| --- | --- | --- | --- |
| California | California, United States | a garden in Barcelona, Spain | last of 4, after a town in Missouri |
| Ohio | Ohio, United States | Ohio County, Indiana | last of 5, after a village in Illinois |
| Victoria | Victoria, Australia | a station in Athens, Greece | third, after the city in Canada |

A link that holds only a place name uses the first result without asking (`locate`, `src/app/index.tsx:35`). For "California" the start or end silently becomes Barcelona. This is the kind of error FR-3 should remove.

Fix: move the region only behind a city that lies in it: same country, and the city's `state` is the region's name. The live answers for Izmir, Manisa, New York and Hatay all carry that `state`. I tried this in a scratch copy: Izmir and Manisa still put the city first, and California stays first. The Izmir fixture in `tests/pre-release.test.ts` lacks `state: 'Izmir'`, which the service does send; add it, and add California as a test. FR-3 and AC-6 should then say "the city of the same name in that region".

```suggestion
const plain = (text = '') =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase();
const plainName = ({ properties: p }: PhotonFeature) => plain(p.name);
// in citiesFirst:
const city = ordered.findIndex(
  (other) =>
    isCity(other) &&
    plainName(other) === plainName(region) &&
    other.properties.country === region.properties.country &&
    plain(other.properties.state) === plainName(region)
);
```

**[MINOR] src/lib/suggest.ts:71 - "Already the best weather" is said when the other times could not be judged**
Problem: `noSuggestionKey` looks only at the chosen time. If that time has complete data and the others were skipped by `knowsLess`, the answer is `none`. Run with a chosen time rated danger (gusts of 80 km/h) and no gust data at any other hour: "Your chosen time already has the best weather for this route." The comment above the function promises the opposite. Before this change the case did not arise, because missing values counted as 0.
How likely: rare today. Open-Meteo returned no hour with partly missing values for 8 places over 17 days.
Fix: make `planner.none` neutral in the six languages, for example "No departure with better weather found within 3 hours." That is true in every case, also when the search window is cut off by the current time or the end of the forecast.

**[MINOR] src/lib/suggest.ts:19 - A gap that moves to another point still makes a time look better (AC-13)**
Problem: `knowsLess` compares totals, not points. Run with gusts missing only at hour 0 and rain from hour 1: the chosen time is "unknown, caution", one hour earlier is "good, unknown". Both have one gap, so the earlier time is suggested, although its second point is better only because its data is missing. The card does say "Incomplete forecast for 1 point". As rare as the finding above.
Fix: compare point by point. In the scratch copy this gives no suggestion here, and the existing suggestion tests pass.

```suggestion
count(candidate, 'unknown') > count(chosen, 'unknown') ||
candidate.some((p, i) => isIncomplete(p.weather) && !isIncomplete(chosen[i].weather));
```

**[MINOR] src/lib/suggest.ts:94 - The arrival target is lost when the applied time passes**
Problem: the target is kept only while `request.departure` equals the applied time. Once that time has passed, the form moves the departure to the next quarter hour by itself (`effectivePlan`). Example: 19:00 is applied, and at 19:01 the form means 19:15. Tapping 💡 then searches without the target and can offer a time that arrives late. I ran `withArrivalTarget` with a departure 15 minutes later: the target is dropped. The rest is read from the code.
Fix: compare with the time the user selected (`plan.date`), not the adjusted one. Or log it in known-issues.md: the form is in departure mode and shows the expected arrival.

## What was checked
| Area | Result |
| --- | --- |
| Late arrival | In arrive-by mode no later time can be offered; the limit is inside `suggestDeparture`. Changing the route, stops, avoid options or mode drops the target. Going to the result screen and back keeps it, because the form stays mounted. |
| Is the remembered target worth it? | Yes. Without it, a second tap on 💡 right after applying offers a late time. I see no simpler way while applying switches the form to departure mode. |
| Readers of the nullable values | `severityOf`, `details`, `summarize`, share text, widget and suggestions handle null; map lines, markers and list rows use the severity colour (grey). The app has no notifications. The icon may still show a sun, from the weather code, which is known. |
| Complete data | Thresholds and their order are unchanged; the added check runs only where "good" was returned. |
| 25 km rule | Covers every stop. The error is an existing `UserError` and is not cached; the plan section treats `noRoad` as permanent. A missing `waypoints` or `distance` does not block a route. OSRM only, as designed. |
| Name comparison and repeats | `İ`, `I`, `ı` and `i` compare as equal; other scripts are compared with themselves. The live Manisa answer went from 5 rows to 3, with the city first. |
| Widget cause | Confirmed. `layout-registry.metro.config.js` turns every import that is not a file path into an empty module, except `expo-widgets` and Metro's async helper. `EMPTY_WIDGET` was therefore undefined. |
| Widget fallback | Safe by reading: missing props arrive as `undefined` on iOS and as null or an empty object on Android, and `received?.rows` covers all three. The registry bundle in `node_modules` (built for iOS after the change) contains the initial props and a function that uses only its own constants and the widget globals. |
| Texts | All new keys exist in six languages. I found none that is wrong or misleading, apart from `planner.none` above. My reading of es, fr, hi and zh is a guess, not a native review. |
| Scope | Matches design.md; the additions are reported in implementation.md and accepted in task.md decision 3. |

**Tests.** `npm test`: `ℹ pass 105`, `ℹ fail 0`; typecheck and lint printed no problems. In a scratch copy I broke ten rules one at a time. Nine made a test fail: arrival limit, late check, both missing-data rules in the suggestion, "unknown" rating, 25 km, repeats, the widget import and the iOS fallback. Not covered: the `ı` replacement in `plainName`. The tests prove the automatic criteria except AC-13 (moving gap) and the state cases above.

**Not verified.** Nothing was run on a device or emulator, and there was no native build. AC-3, AC-5, AC-8, AC-10 and AC-14 stay manual. I did not build the Android registry bundle myself.

## Security Review
- **Data sent**: no new request, field or recipient. `region` stays in the result list and is not stored or shared.
- **Untrusted input**: the new Photon and OSRM fields are only compared, never used in a URL or as code.
- **Secrets, permissions, dependencies, `app.json`**: unchanged.

## Assumptions
- Someone who types the name of a state wants the state, unless a city of that name lies in it.

## Risks and open questions
- **blocking**: the MAJOR finding.
- **non-blocking**: on iPhone, traffic can change the travel time after a suggestion is applied (requirements.md, risks).

## Knowledge updates proposed
- `docs/knowledge/architecture.md`: widget files must import with relative paths, because the build step that embeds the empty state does not resolve `@/`.
- `docs/knowledge/known-issues.md`: any MINOR finding that is not fixed now.

## Handoff notes
- Manager: FR-3 and AC-6 need the narrower wording, because the code follows their present text.
- For the re-review I need only the diff of `places.ts`, `suggest.ts`, the strings and the tests.

## Re-review 1 — `823742b..7be5ebf` (2026-12-28)
**Verdict: APPROVE** (no BLOCKER or MAJOR; 1 new MINOR)

| Finding | State |
| --- | --- |
| [MAJOR] A state is moved behind unrelated towns | Resolved. The city must have the same name, the same country and the region's name as its `state`. Five more live searches (Aydın, Ordu, Batman, Salzburg, Valencia) put the right city first. |
| [MINOR] "Already the best weather" | Resolved. `planner.none` makes no such claim in any of the six languages; `noneIncomplete` is gone from code and texts. |
| [MINOR] A gap that moves to another point | Resolved. `losesValue` is stricter than my suggestion: it also stops a gap that moves to another value at the same point. A candidate with complete data is never rejected by it. |
| [MINOR] Arrival target lost when the time passes | Resolved. The target is matched with `plan.date`, which does not move by itself. Arrive mode and a closed plan section give `null`, so the old target is not used there. |

**[MINOR] src/lib/places.ts:59 - A result between the state and its city still comes first**
Problem: the region moves behind the city, so everything between them moves up. AC-6 says the city comes first. Two tests expect the opposite: with "Aydın" (province, village in Adana, city) the village comes first, and with "Izmir" the gulf does. A link with only a name would then use the village. The first review missed this, and its suggested fix kept it. In all my live answers the city came directly after its province, so I have not seen it happen.
Fix: move the city in front of the region instead. In a scratch copy this put the city first in both cases; the only tests that failed were those two, because of the order they expect.

```suggestion
if (city > from) ordered.splice(from, 0, ...ordered.splice(city, 1));
```

**Checks.** `npm test`: `ℹ pass 108`, `ℹ fail 0`; typecheck and lint printed no problems. In a scratch copy I undid five rules one at a time (country, state, `ı`, `losesValue`, selected time); each made a test fail, so the `ı` gap from the first review is closed too. Nothing was run on a device; the new prop was checked by reading. The new es, fr, hi and zh texts have had no native review.

## Re-review 2 — `940fa4c..a17e977` (2026-12-29)
**Verdict: APPROVE** (no open finding)

**[MINOR] A result between the state and its city still comes first:** resolved. The city now moves in front of its region and nothing else changes place. I also ran `searchPlaces` on made-up answers with two regions, with the city already first, without a city, and with no results: the order was right each time.

**Guide (`src/components/tutorial.tsx`)**, read together with the installed React Native sources, not run:

| Question | Result |
| --- | --- |
| Text that fits | Still centred. The content container and `body` both grow to the height of the scroll area. |
| Text that does not fit | `body` takes its full height, so it scrolls. Header, dots and buttons are outside and keep their place. |
| Start of a step | `goTo` scrolls to the top without animation before the step changes, forwards and backwards. Closing unmounts the content, so the guide opens at the top again. |
| Live region | The same view with the same content as before, only inside the scroll area. I see no reason for a changed announcement; TalkBack has to confirm it. |
| Swipe-down on iOS | `onRequestClose` still closes the guide (`RCTModalHostViewComponentView.mm:328`). With `alwaysBounceVertical={false}`, text that fits does not scroll, so the gesture should reach the sheet. For text that scrolls, a pull from the top should do the same; this is an expectation about iOS and needs a device. |
| Header at large text | The step number can shrink and wrap, "Skip" keeps its width, there is a gap between them, and the row can grow. The icon can no longer cover it, because the scroll area clips its content. |

**Checks.** `npm test`: `ℹ pass 108`, `ℹ fail 0`; typecheck and lint printed no problems. The guide has no automated test, so its device checks (AC-14, swipe-down, TalkBack) stay with QA.

## Re-review 3 — rework 3, on top of `ab716e1` (2026-12-29)
**Verdict: APPROVE** (architect agent; read before the commit)

- **Correctness:** the limit is the earliest of the plan limit, arrival minus travel time, and the first calculated departure. It can only remove offers. It survives chains, and the target is forgotten in the same cases as before. The first arrive-by search and routes without traffic are unchanged. The new field is on `Trip`, not `TripRequest`, so a link cannot set it.
- **Tests:** without the new limit both new tests fail (07:30 is offered); carrying on the wrong departure makes the chain test fail. The wiring in `suggest-button.tsx` has no test; it was read.
- **An earlier but busier hour:** mostly theoretical. In a simulation with made-up hourly travel times, no offer arrived later than the first plan, unless leaving earlier was made to arrive later on purpose.
- **[MINOR, existing, can wait] `trip.ts:109`:** the first calculated departure is itself an estimate (one repeated query), so with traffic it can be some minutes late.

Nothing was run on a device, and no real Apple or Google travel times were requested.
