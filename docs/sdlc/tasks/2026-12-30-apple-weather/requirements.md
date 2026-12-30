# Requirements — 2026-12-30-apple-weather
- Agent: requirements-analyst · Stage: 2 Requirements · Status: complete (G1 waits for Q1 to Q5)
- Inputs read: task.md; AGENTS.md, README.md; docs/knowledge/{decisions,known-issues}.md; docs/sdlc/workflow.md; PRD and UX spec; at `ea7f68f`: `src/lib/{weather,trip,suggest,geo,departure,widget-data,trip-text}.ts`, `src/app/result.tsx`, `src/components/{trip-planner,suggest-button}.tsx`, `modules/apple-routing/`, app.json; PR #12 requirements at `29a6218`; PR #17 at `9847bb9` (policy, `tests/data-inventory.test.ts`, decisions, app.json); the public sources listed under [Facts](#facts-and-sources)
- Date: 2026-12-30

## Summary for Baran and balmonderb
**The idea:** the iPhone app takes its forecast from Apple Weather (WeatherKit). Android and web keep Open-Meteo.

**Recommendation: do not build it now.** Keep Open-Meteo on all platforms, and use this document if the plan changes. Reasons:
1. **If the app stays free, without ads or subscriptions,** the free Open-Meteo service is allowed on iPhone too. Its limits count by IP address and application, and one trip uses 3 to 25 of 10,000 calls a day.
2. **If the app gets ads or subscriptions,** Apple Weather solves only the iPhone half. Android would still need a paid Open-Meteo plan. That plan uses a key, and a key inside an app is public (D-002).
3. It needs a paid Apple Developer membership even for testing, shortens planning on iPhone from 14 to 10 days, and can give different warnings on iPhone and Android for the same trip.

**It makes sense when** the app becomes commercial, or Open-Meteo is not reliable enough on iPhone.

### Questions
Q1 to Q5 are **blocking**: they change what gets built. One line per answer is enough.

| # | Question | Options | Recommendation | Who |
| --- | --- | --- | --- | --- |
| Q1 | Build this now, later or not at all? | (a) now, after PR #12 and #17 are merged; (b) later, when the app becomes commercial; (c) no | (b) | both |
| Q2 | Will the app have ads or subscriptions? | (a) no; (b) ads; (c) subscriptions; (d) not decided | (a) for the first release | both |
| Q3 | On iPhone, is planning up to 10 days ahead acceptable (today 14)? | (a) 10 on iPhone, 14 on Android and web; (b) 10 everywhere; (c) no, keep 14 | (a) | both |
| Q4 | Who owns, or will buy, the paid Apple Developer membership? | a name, or "nobody yet" | One named owner. Without one, nothing can be tested | both |
| Q5 | What happens when Apple Weather fails? | (a) use Open-Meteo for that trip; (b) show the error and "Try again" | (a) if Q2 is "no"; (b) if Q2 is ads or subscriptions, unless we pay for Open-Meteo | both |

If Q1 is (b) or (c), Q3 to Q5 can wait. The rest of this document assumes Q1 (a), Q2 (a), Q3 (a) and Q5 (a).

### The options compared
| | A: Apple Weather on iPhone | B: stay with free Open-Meteo |
| --- | --- | --- |
| App without ads or subscriptions | allowed | allowed |
| App with ads | the WeatherKit terms (Attachment 8) have no rule against ads; Android still needs a paid plan | not allowed |
| App with subscriptions | users may not pay for Apple's data in its original form; the app shows that data today, so this needs a closer look | not allowed |
| Allowance | 500,000 calls a month, shared by all users | 10,000 a day "by IP addresses and application" |
| Forecast range | 10 days | 16 days |
| Work | native iOS code, new build, credit, policy and store answers | none, except the missing Open-Meteo link (see below) |
| Same result on iPhone and Android | not always | yes |

**Found on the way, for every option:** Open-Meteo asks for a **link** next to its data. The app shows only the text "Open-Meteo.com" (`src/app/result.tsx:150`), and the widget shows no source. A small separate task can fix this now.

## Outcome
Drivers with an iPhone get the forecast along their route from Apple Weather, with the same warning rules as today. The team gets a source for iPhone that a commercial app may use. Drivers on Android and web notice no change.

## Current behavior
- **One source:** `fetchHourly` sends all points of a trip to Open-Meteo in one request (`src/lib/weather.ts:65-84`). If it fails, the screen shows an error and "Try again".
- **Points:** about one every 30 minutes, at least 3, at most 25 (`src/lib/geo.ts:10-12,75-80`).
- **Requests:** opening a result asks for the forecast. The lamp button asks again, separately (`src/components/suggest-button.tsx`). Forecasts are not kept between the two.
- **Warnings:** `severityOf` uses the weather code, gusts, snow, rain, temperature and visibility. If rain, snow or gusts are missing, the point is "unknown", never "good" (`src/lib/weather.ts:87-120`).
- **Range:** 14 days can be chosen (`FORECAST_DAYS`). Points beyond the forecast say "This time is beyond the forecast range".
- **Departure suggestion:** tries ±3 hours with the data it already has. It never suggests a time that has less data (`src/lib/suggest.ts:19-25,45-71`).
- **Widget:** keeps the forecast on the phone and empties one hour after arrival (`src/lib/widget-data.ts:71`).

## Scope
**In scope**
- Hourly forecasts from WeatherKit in the iPhone app, through its Swift API.
- Credits for both sources: result screen, shared text, widget.
- Planning range on iPhone; behavior when Apple Weather fails.
- Privacy policy, store answers, README and texts in tr, en, es.

**Out of scope**
- WeatherKit on Android or web. Its REST API needs a private key, and Apple says never to distribute it. That means a server (against D-001).
- Apple's severe weather alerts, next-hour rain and other new weather data.
- New warning rules or thresholds.
- A setting to choose the source.
- A paid Open-Meteo plan, ads, subscriptions.

## Functional requirements
**Source**
- **FR-1** On an iPhone with **iOS 18 or later**, in a build that has WeatherKit, forecasts come from Apple Weather. This covers the result screen and the lamp button.
- **FR-2** Android, web, Expo Go, builds without WeatherKit and iPhones with iOS 16 or 17 use Open-Meteo, as today. Reason for iOS 18: Apple gives the hourly snow amount only from iOS 18. Without it, no point could ever be "good".
- **FR-3** One trip uses one source. Points from Apple and Open-Meteo are never mixed.

**Warning rules**
- **FR-4** Both sources go through the same `severityOf` rules and thresholds. Apple's values are first converted to today's units:

  | Value | Unit in the app | From Apple |
  | --- | --- | --- |
  | Temperature | °C | `temperature` |
  | Rain and other precipitation | mm in the hour, as water | `precipitationAmount` |
  | Chance of precipitation | 0–100 | `precipitationChance` (0–1) × 100 |
  | Snow | cm in the hour, as snow depth | `snowfallAmount` |
  | Gusts | km/h | `wind.gust`, may be missing |
  | Visibility | m | `visibility` |
  | Day or night | yes/no | `isDaylight` |

- **FR-5** A value that Apple does not give stays "missing"; it is never replaced by 0. If gusts are missing and nothing else is a problem, the point is "unknown" with today's text "incomplete data". Normal wind speed is not used in place of gusts.
- **FR-6** Rain, snow and gusts come from the hour that contains the arrival time. Apple marks an hour by its **start**; Open-Meteo's amounts are for the hour **before** the mark. Arrival at 14:20 therefore uses Apple's 14:00 hour.

**Weather conditions**
- **FR-7** Apple's 34 conditions map to today's codes, icons and texts:

  | Apple condition | Code | Shown as | Warning from the code alone |
  | --- | --- | --- | --- |
  | clear / mostlyClear / partlyCloudy | 0 / 1 / 2 | as today | none |
  | mostlyCloudy, cloudy | 3 | Overcast | none |
  | foggy | 45 | Fog | caution |
  | drizzle | 51 | Drizzle | none |
  | rain | 61 | Rain | none; 1 mm or more gives caution, as today |
  | sunShowers | 80 | Showers | none; same |
  | heavyRain | 65 | Heavy rain | caution |
  | freezingDrizzle, freezingRain | 56, 66 | Freezing rain | danger |
  | flurries, sunFlurries | 71 | Snow | caution |
  | snow, blowingSnow | 73 | Snow | caution; 1 cm or more gives danger, as today |
  | heavySnow, blizzard | 75 | Heavy snow | danger |
  | isolatedThunderstorms, scatteredThunderstorms, thunderstorms | 95 | Thunderstorm | danger |
  | hail, strongStorms, tropicalStorm, hurricane | 96 or 99 | Thunderstorm | danger |
  | sleet, wintryMix | new | **new text** "Sleet", snow icon | caution |
  | haze, smoky | new | **new text** "Haze or dust", fog icon | none; visibility decides |
  | blowingDust | new | same new text and icon | caution |
  | breezy, windy, hot, frigid | 0 to 3, from cloud cover | as today | none; gusts, rain and visibility decide |

- **FR-8** If Apple adds a condition the app does not know, the point counts as incomplete: known values can still give a warning, but it is never "good".

**Planning range**
- **FR-9** Where Apple Weather is the main source (FR-1), the user can choose **10 days**: today and the next 9. Elsewhere it stays 14. The range does not change when one trip falls back to Open-Meteo.
- **FR-10** Apple's forecast ends about 240 hours from now. The last time that can be chosen is about 216 hours from now, so a trip of up to about 20 hours and its +3 hour suggestion window still fit. On a longer trip, points after the end show today's "beyond the forecast range" text and are "unknown".
- **FR-11** The suggestion keeps its rules: ±3 hours, no extra forecast request for each time it tries, and never a time with less data.

**Credits**
- **FR-12** The credit names the source that was really used for that trip:

  | Place | Apple Weather | Open-Meteo |
  | --- | --- | --- |
  | Result screen | the official Apple Weather mark (light and dark version) and a link to Apple's legal page | the name as a link to open-meteo.com, and a link to the CC BY 4.0 licence |
  | Shared text | "Apple Weather" in words and the address of the legal page | "Open-Meteo.com", as today |
  | Widget | "Apple Weather" in the line with the forecast time | "Open-Meteo" in the same line |

- **FR-13** Next to the credit, one short sentence says that HavaTakip calculates the warnings. Both sources ask us to say when data was changed.
- **FR-14** If the picture of the mark cannot be loaded, the words "Apple Weather" are shown. The credit is never empty.

**When Apple Weather fails**
- **FR-15** If the forecast of any point fails (no permission, over the limit, timeout, other error), the whole trip is asked from Open-Meteo, once. The credit then says Open-Meteo. There is no extra message. *(Q5 (b): no Open-Meteo request; today's weather service error and "Try again".)*
- **FR-16** If Open-Meteo fails too, or the phone is offline, today's errors appear.
- **FR-17** All WeatherKit errors are handled the same way. The Swift API has only two of its own errors, "permission denied" and "unknown", so the app cannot count on recognizing "over the limit".

## Non-functional requirements
- **NFR-1 Calls.** One WeatherKit request covers one place, so a trip needs one per point, 3 to 25. Each request covers all hours the trip and the suggestion need. Closing or redrawing a screen causes no new requests.

  | Trip | Points | Trips a month in 500,000 calls | If the lamp is used once per trip |
  | --- | --- | --- | --- |
  | 1 hour or less | 3 | about 166,000 | about 83,000 |
  | 4 hours | 9 | about 55,000 | about 27,000 |
  | 12 hours or more | 25 | 20,000 | 10,000 |

- **NFR-2 No secrets.** No private key, token or WeatherKit REST address in the app or the repository (D-001, D-002).
- **NFR-3 Location.** The app still does not ask for the phone's location. Coordinates are rounded to 4 decimals (about 11 m), as today, so the policy text stays true.
- **NFR-4 Storage.** Apple allows its data to be stored only for a short time and to improve performance. The app adds no new forecast storage. The widget is a separate point (R-2).
- **NFR-5 Speed.** Up to 25 requests replace one. Target: a 25-point trip shows its forecast within 5 seconds on a normal connection. The trial (R-1) confirms or changes this number.
- **NFR-6 Languages.** New texts exist in tr, en and es (D-013). "Apple Weather" is not translated.
- **NFR-7 Accessibility.** VoiceOver reads the mark as "Apple Weather" and the links as links. Touch area at least 44 × 44. Text follows D-012.
- **NFR-8 Building without a membership.** Baran's Android and web work, Expo Go and the tests need no Apple membership. A developer without one can still run the app on the iPhone simulator, with Open-Meteo.
- **NFR-9 Privacy texts.** Before a release with this change:
  - the policy (tr, en) names Apple Weather: what is sent (points along the route, dates), when, and that Open-Meteo is used on Android, web and as the fallback;
  - its sentence about cookies and stored answers also excludes Apple's weather service, because D-015 does not cover Apple's own framework;
  - App Privacy keeps "Precise Location". Apple says we need not declare what Apple itself collects, but routes and Open-Meteo still need it (D-018);
  - the privacy manifest is checked in the built app. No WeatherKit entry was found to be required, but this is unverified.
- **NFR-10 Terms.** The app is not described as an emergency or life-saving tool. If it counts as "real-time weather guidance", Apple requires a fixed notice in the user agreement (R-3).

## Acceptance criteria
| ID | Given / When / Then | Verify | Covers |
| --- | --- | --- | --- |
| AC-1 | Given the same values from Apple and from Open-Meteo, when severity is calculated, then it is the same; tested just below, at and above every threshold | auto | FR-4 |
| AC-2 | Given Apple values in other units (m/s, inches, 0–1), when they are converted, then they match the table in FR-4 | auto | FR-4 |
| AC-3 | Given calm, dry Apple data without gusts, when severity is calculated, then it is "unknown" and the row says "incomplete data"; with 1 mm of rain it is "caution" | auto | FR-5 |
| AC-4 | Given arrival at 14:00, 14:20, 14:40 and 15:00, when Apple data is read, then the hours 14, 14, 14 and 15 are used | auto | FR-6 |
| AC-5 | Given each of the 34 conditions, when it is mapped, then code, icon, text and warning match FR-7; the test fails if one is missing | auto | FR-7 |
| AC-6 | Given an unknown condition with calm values, then the point is "unknown"; with gusts of 80 km/h it is "danger" | auto | FR-8 |
| AC-7 | Given Apple Weather is the main source, when the latest time is calculated, also across a clock change, then it is 9 calendar days from today; otherwise 13 | auto | FR-9 |
| AC-8 | Given a 20-hour trip at the latest time and 240 hours of data, then every point has a forecast; given a 30-hour trip, then only the points after the end are "unknown", with the "beyond the forecast range" text | auto | FR-10 |
| AC-9 | Given a trip near the end of the data, when a better time is searched, then no time with less data is suggested and no new forecast request is sent | auto | FR-11 |
| AC-10 | Given one point of 25 fails, when the trip is planned, then Open-Meteo is asked once for all points and the trip's source is Open-Meteo | auto | FR-3, FR-15 |
| AC-11 | Given both sources fail, then the error is today's weather service error, and "no connection" when offline | auto | FR-16 |
| AC-12 | Given no WeatherKit module, or iOS below 18, then Open-Meteo is used and the range is 14 days | auto | FR-2, FR-9 |
| AC-13 | Given a trip from each source, when the shared text and the widget data are built in tr, en and es, then each names the right source; the Open-Meteo shared text is the same as before | auto | FR-12, NFR-6 |
| AC-14 | Given a trip with n points, then exactly n WeatherKit requests are sent, and none when the screen redraws | auto | NFR-1 |
| AC-15 | Given the source files and `app.json`, when they are searched, then there is no `weatherkit.apple.com/api`, key file or token, and no location permission | auto | NFR-2, NFR-3 |
| AC-16 | Given the policy pages, when the inventory tests run, then Apple Weather is named in tr and en, and the new native module is on the list | auto | NFR-9 |
| AC-17 | Given an iPhone with iOS 18 or later and a signed build, when a trip is planned, then the forecast, the mark and the legal link appear in light and dark mode, and the link opens Apple's page | manual-ios | FR-1, FR-12 to FR-14 |
| AC-18 | Given the same iPhone, when 10-day planning is opened, then the last day chip is 9 days from today | manual-ios | FR-9 |
| AC-19 | Given a build without WeatherKit access, when a trip is planned, then the forecast comes from Open-Meteo with its credit | manual-ios | FR-15, NFR-8 |
| AC-20 | Given the small and medium widget in tr, en and es, then the source name is readable and both dates are still there | manual-ios, manual-android | FR-12 |
| AC-21 | Given VoiceOver, when the credit is reached, then the name and the link are read | manual-ios | NFR-7 |
| AC-22 | Given a 25-point trip on a normal connection, then the forecast appears within the NFR-5 target | manual-ios | NFR-5 |
| AC-23 | Given Android and web, when trips are planned up to 14 days ahead, then all works as before, and the Open-Meteo links open | manual-android, manual-web | FR-2, FR-12 |

## Impact
| Area | Files / items | Change expected |
| --- | --- | --- |
| Logic | `src/lib/weather.ts`, `trip.ts`, `suggest.ts` | Source choice, conversion, mapping, source stored with the trip |
| Range | `src/lib/departure.ts` (takes the number of days already), `src/app/index.tsx`, `trip-planner.tsx`, `suggest-button.tsx` | `FORECAST_DAYS` is no longer one fixed number |
| Native | new iOS module, like `modules/apple-routing` | Swift, WeatherKit |
| Config | `app.json` | WeatherKit entitlement; new native build, no over-the-air update |
| Screens | `src/app/result.tsx` | Credit with links. PR #12 changes the same file |
| Shared text, widget | `src/lib/trip-text.ts:80`, `src/lib/widget-data.ts`, `src/widgets/` | Source name. PR #12 changes the widgets too |
| Texts | `src/lib/strings.ts`, `src/lib/locales/es.ts` | Two weather texts, the "warnings" sentence, link labels |
| Privacy (PR #17) | `docs/site/privacy/{tr,en}`, `tests/data-inventory.test.ts`, `tests/privacy-policy.test.ts` | New service and module; store answers checked |
| Docs | README "Servisler", architecture.md, KI-4 | New source |
| Existing tests | `tests/lib.test.ts`, `features.test.ts`, `http.test.ts` | Should pass unchanged for Open-Meteo |
| Storage keys | – | None |

**Order:** no code before PR #12 and PR #17 are merged. All three change the result screen, and this task changes the policy that PR #17 adds.

## Conflicts with existing decisions or docs
- **PRD and UX spec: "up to 14 days ahead".** Options: 10 days on iPhone, or keep 14. This is Q3.
- **PRD: "free to run on iPhone".** WeatherKit has no extra cost up to 500,000 calls a month, but needs the paid membership. This is Q4. A store release needs the membership anyway.
- **PR #12 (approved): the shared text stays exactly as it is (its FR-7), and widget content stays as it is (its FR-21).** The source name in the widget is new. The Open-Meteo shared text does not change. Options: (a) accept these additions here; (b) no credit in the widget, which may break the terms. Recommendation: (a). It is decided together with Q1.
- **D-001 and D-002:** no conflict. The phone calls Apple directly and there is no key. D-001's list of services needs a new entry.
- **D-004:** no conflict. Android keeps working as today.
- **D-015 (PR #17):** Apple's framework does not use our `request()`, so "no cookies, no cache" is not promised for it (NFR-9).

## Facts and sources
Read on 2026-12-30.

**Verified**
| Fact | Source |
| --- | --- |
| The hourly forecast reaches about 240 hours; one request returns at most about 240 hours | [hourly(startDate:endDate:)](https://developer.apple.com/documentation/weatherkit/weatherquery/hourly(startdate:enddate:)) |
| One request takes one location | `WeatherService.weather(for: CLLocation, …)` in the WeatherKit `.swiftinterface`, Xcode 27.3 |
| Hourly fields exist for rain, chance, visibility, temperature and daylight; `gust` is optional; `snowfallAmount` needs iOS 18 | same file; [HourWeather](https://developer.apple.com/documentation/weatherkit/hourweather) |
| `snowfallAmount` is snow depth; `precipitationAmount` is the water equivalent; an hour is marked by its start | [snowfallAmount](https://developer.apple.com/documentation/weatherkit/hourweather/snowfallamount), [precipitationAmount](https://developer.apple.com/documentation/weatherkit/hourweather/precipitationamount), HourWeather |
| 34 conditions; two errors | `.swiftinterface` |
| 500,000 calls a month per membership; 1 million costs US$49.99 | [Get started](https://developer.apple.com/weatherkit/get-started/) |
| The mark and the legal link are required; changed data needs a notice | same page, "Apple Weather and third-party attribution" |
| WeatherKit is available with the Apple Developer Program, not with a free account | [Supported capabilities (iOS)](https://developer.apple.com/help/account/reference/supported-capabilities-ios/) |
| No fee for the data in its original form (1.2); no emergency use (1.3); limited storage (1.6); notice for real-time guidance (2.2); no rule about ads in this attachment | [License agreement](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/), Attachment 8 |
| The REST API needs a signed token; "Never distribute your private key" | [REST authentication](https://developer.apple.com/documentation/weatherkitrestapi/request-authentication-for-weatherkit-rest-api) |
| Open-Meteo free: non-commercial only; apps with ads or subscriptions are commercial; 600 a minute, 5,000 an hour, 10,000 a day, "by IP addresses and application" | [Terms](https://open-meteo.com/en/terms) |
| A paid Open-Meteo plan uses a key in each request | [Pricing](https://open-meteo.com/en/pricing) |
| Open-Meteo counts each place in a request as at least one call. So today's 25-point trip is 25 calls, not 1 | [Source code](https://github.com/open-meteo/open-meteo/blob/main/Sources/App/Helper/Writer/ForecastApiResult.swift), `calculateQueryWeight`. The pricing page does not say it clearly |
| Open-Meteo asks for a link next to the data, a licence link and a note about changes | [Licence](https://open-meteo.com/en/licence) |
| Open-Meteo amounts are for the preceding hour | [Docs](https://open-meteo.com/en/docs) |

**Not verified**
- How often Apple leaves out gusts, for example in Türkiye.
- What the app gets when the monthly allowance is used up.
- Whether a request with several kinds of data counts as one call. This task needs only the hourly kind.
- Whether WeatherKit works on the simulator, or with a build signed by a free account.
- Whether WeatherKit works without location permission. The API takes coordinates and no page we read asks for permission.
- Whether the words "Apple Weather" are enough in a shared text and in a widget.
- How Open-Meteo counts "application" for an app on many phones.
- The price of the membership and of the paid Open-Meteo plans.

## Recommended track
L — new service with its own terms, native iOS code, an entitlement and a policy change.

## Assumptions
- **A-1** iPhones with iOS 16 and 17 keep Open-Meteo (FR-2). If the app becomes commercial, they have the same problem as Android.
- **A-2** "Sleet" and "Haze or dust" are new texts, because "Snow" and "Fog" would be wrong. They reuse existing icons, so PR #12 needs no new drawings.
- **A-3** Sleet and blowing dust give caution. Isolated thunderstorms give danger, like every thunderstorm today, although Apple uses the word for small areas.
- **A-4** A hurricane is shown as "Thunderstorm" with danger. It is too rare on these routes for its own text.
- **A-5** The iPhone range stays 10 days after a fallback, so the day list does not jump.

## Risks and open questions
Q1 to Q5 above are **blocking**. The others are **non-blocking** for G1:
- **R-1 Missing gusts.** If Apple often leaves out gusts, most points would be "unknown" and the change would make the app worse. Before the full build, do a short trial with a real membership: about 20 places in Türkiye and Europe, 10 days, count missing values and measure the time. Stop if many are missing.
- **R-2 Widget storage.** The widget keeps the last forecast on the phone. Apple's rule 1.6 allows only temporary storage. The membership owner asks Apple before code starts.
- **R-3 User agreement.** Does a trip forecast count as "real-time weather guidance"? If yes, the app needs an agreement with Apple's notice. The membership owner asks Apple. This document is not legal advice.
- **R-4 Different results.** Two people can see different warnings for the same trip on iPhone and Android. The credit shows why.
- **R-5 Shared allowance.** All iPhone users share 500,000 calls. The app has no server and cannot count them; the owner must look at the usage in the Apple account.
- **R-6 Open-Meteo fallback is not free of rules.** It is allowed only while the app is non-commercial. If Q2 changes later, FR-15 must change in the same release.
- **Optional, separate tasks:** (1) add the Open-Meteo link now; (2) arrival at 14:20 reads Open-Meteo's 14:00 value today, which covers 13:00 to 14:00, so check whether the next hour is better; (3) reuse the lamp's forecast on the result screen, to save calls.

## Knowledge updates proposed
- `known-issues.md` KI-4: the free Open-Meteo service forbids ads and subscriptions; each point counts as at least one call; the required link is missing in the app.
- `decisions.md`: a new entry with the answer to Q1 and Q2, also if the answer is "not now". If built, it adds WeatherKit to D-001's services and records the source order and the 10-day range.

## Handoff notes
- Manager: please ask Q1 and Q2 first. If Q1 is (b) or (c), close or pause the task after recording the decision.
- Manager: the table in task.md says "No rule about ads found … the license agreement was not read". Attachment 8 has now been read; the full agreement has only been searched for WeatherKit and advertising terms.
- Architect: the trial (R-1) comes before the design is final. Check in the design: entitlement and signing without a membership (NFR-8), rate of parallel requests, and how the mark is loaded (Apple gives it as web addresses, a new request to Apple).
- No tests, lint or build were run; this stage changes documents only.
