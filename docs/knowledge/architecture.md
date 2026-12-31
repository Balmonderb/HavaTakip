# Architecture

How HavaTakip is built. For features and setup see the Turkish [README](../../README.md); for rules every change follows see [AGENTS.md](../../AGENTS.md). Versions are in `package.json` (Expo SDK, React Native, React); this file does not repeat them.

## System overview

HavaTakip runs entirely on the device: no backend, no accounts. Everything that is not UI lives in `src/lib/` as plain TypeScript, so `npm test` covers it on any machine.

```mermaid
flowchart TB
  subgraph UI["Screens and UI (React Native, Expo Router)"]
    app["src/app/<br/>index (Plan) · result (Forecast) · handle-share · _layout"]
    comp["src/components/<br/>trip-planner · place-input · route-map(.web) · suggest-button · feedback-button · app-header · tutorial · text-size-provider · clear-history · confirm-dialog · privacy-link"]
    hooks["src/hooks/<br/>use-language · use-recent-trips · use-route-duration · use-tutorial · use-theme · use-text-size · use-modal-status-bar · use-widget-trip · use-clear-history"]
    widget["src/widgets/<br/>trip-widget.ios (SwiftUI) · trip-widget.android (Compose) · update(.web)"]
  end
  subgraph LIB["src/lib/ (plain TypeScript, no React Native imports)"]
    trip["trip · departure · suggest · trip-text · widget-data"]
    svc["routing · route-cache · route-estimate · weather · places · feedback · http"]
    util["maps-link · geo · format · markers · history · shared-inbox · privacy · strings + locales/"]
  end
  native["modules/apple-routing<br/>(Swift, MapKit, iOS only)"]
  store[("AsyncStorage<br/>recent-trips · language · tutorial-seen · widget-trip")]
  subgraph EXT["Public services (called from the device)"]
    apple["Apple MapKit"]
    google["Google Routes API<br/>(optional key)"]
    osrm["OSRM"]
    meteo["Open-Meteo"]
    photon["Photon"]
    form["Google Form"]
    tiles["Map tiles: Apple / Google / OSM (web)"]
    pages["GitHub Pages<br/>(privacy policy)"]
  end
  app --> comp & hooks & LIB
  comp --> hooks & LIB
  hooks --> LIB & store
  hooks --> widget
  svc -->|setAppleRouter| native --> apple
  svc --> google & osrm & meteo & photon & form
  comp --> tiles & pages
```

## Screens and main flow

| Route | File | Role |
| --- | --- | --- |
| `/` | `src/app/index.tsx` | Plan screen: places (`PlaceInput` → Photon), stops, avoid choices, trip time (`TripPlanner`), a note that place searches go to Photon, recent trips with `ClearHistory`, 💡 `SuggestButton`, 💬 `FeedbackButton`, `PrivacyLink`. Builds a `TripRequest` and pushes `/result?trip=<JSON>`. |
| `/result` | `src/app/result.tsx` | Forecast screen: `planTrip(request)` → map (`RouteMap`), one card per point, share text, widget update (`showTripOnWidget`). |
| `/handle-share` | `src/app/handle-share.tsx` | Receives OS share payloads (expo-sharing), stores the text in `shared-inbox`, returns to `/` with `sharedAt`. No UI. |
| — | `src/app/+native-intent.ts` | Redirects `expo-sharing` launches to `/handle-share`. |
| — | `src/app/_layout.tsx` | Stack navigator, theme, `LanguageProvider`, `TextSizeProvider` (text size changes on iOS and Android, D-012), header, opening screen; registers the Apple router (`setAppleRouter`). |

```mermaid
sequenceDiagram
  participant U as User
  participant P as Plan (index.tsx)
  participant R as Forecast (result.tsx)
  participant T as lib/trip.planTrip
  participant RT as lib/routing
  participant W as lib/weather
  U->>P: places / shared Maps link / recent trip, time
  P->>R: router.push('/result', { trip: JSON(TripRequest) })
  R->>T: planTrip(request)
  T->>RT: fetchRouteCached(stops, departure, avoid)
  RT-->>T: Route (Apple → Google → OSRM)
  T->>W: fetchHourly(sample points, ±3 h window)
  W-->>T: hourly forecasts
  T-->>R: Trip (points with eta, weather, severity)
  R->>U: map + cards, Share, widget update
```

Shared Maps links: OS share sheet → `+native-intent` → `handle-share` → `shared-inbox.putShared` → Plan screen `takeShared` → `maps-link.readSharedRoute` (finds the Google/Apple Maps URL, parses stops, waypoints and avoid choices). The text is not passed as a route param because Expo Router decoded it again and broke `+` in links (see `shared-inbox.ts`). A blank share is ignored: Android can deliver the same share again without its text. Read shares only with `getSharedPayloads`: expo-sharing's `getResolvedSharedPayloadsAsync` and `useIncomingShare` request every shared address themselves, outside `http.ts`, which would make the privacy policy false.

The `trip` parameter of `/result` is untrusted: any web page can open `havatakip://result?trip=…`. `parseTripRequest` (`trip.ts`) validates every field; a new `TripRequest` field must be added there.

## `src/lib` modules

| Module | Responsibility |
| --- | --- |
| `trip.ts` | `planTrip`: route → timeline → sample points → weather per point at its ETA; arrive-by planning (`routeArrivingBy`, `arrivalRequeryTime`). Types `TripRequest`, `Trip`, `TripPoint`. |
| `routing.ts` | Route providers in order Apple (native module) → Google Routes (if `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY`) → OSRM; `fetchRouteCached` / `peekRoute`; `supportedAvoid`. An OSRM route is refused (`noRoad`) if a stop is more than 25 km from its road, because OSRM moves any point to a road, even across an ocean. |
| `route-cache.ts` | `RouteCache`: FIFO, max 20 entries; traffic-aware results 30 min per hour slot, OSRM fallback 5 min; errors never cached. Shared by planner and results. |
| `route-estimate.ts` | Duration estimates for the planner (arrive-by), failure status, permanent-error detection. |
| `weather.ts` | Open-Meteo hourly forecast, `weatherAt`, `severityOf` (good / caution / danger / unknown; missing rain, snow or gusts is unknown, never good), `describe` (icon + text key). `FORECAST_DAYS = 14`. |
| `departure.ts` | Time math: next quarter hour, plan limits (now … 14 days), stepping, day index, DST-safe. |
| `suggest.ts` | Better departure within ±3 h in 30-min steps, reusing the already downloaded forecast (no extra requests). Never offers a time that misses the arrive-by target, or one where a value known at the chosen time is missing. |
| `trip-text.ts` | Title, times, arrive-by note, summary, share message (WhatsApp etc.). |
| `maps-link.ts` | Find and parse Google Maps / Apple Maps direction links. Requests only short links: `maps.app.goo.gl`, `maps.apple`, and `goo.gl` only under `/maps/`. |
| `places.ts` | Photon place search. A city comes before the province or state of the same name it lies in; provinces and states are marked as regions; repeated rows are dropped. |
| `geo.ts` | Haversine, timeline building and sampling along the route. |
| `feedback.ts` | Parses `EXPO_PUBLIC_FEEDBACK_FORM_URL` (prefilled Google Form link) and posts feedback to `formResponse`. |
| `http.ts` | `request` with a 20 s timeout and the User-Agent `HavaTakip/<version>` on iOS and Android (`setUserAgent`, called in `_layout.tsx`): Photon refuses Android's default `okhttp/…` with HTTP 403. Not set on web, where OSRM's CORS answer does not allow the header. Every request goes without cookies and asks for no cached copy (D-015); `UserError` (error key → localized message via `errorMessage`). |
| `history.ts` | Recent trips (max 3) parse/add. |
| `widget-data.ts` | Widget timeline props from trip points. |
| `privacy.ts` | Address of the policy page: Turkish for `tr`, English for every other language (D-014). |
| `markers.ts` | Which map markers are visible. |
| `format.ts` | Time, day, km, duration, decimal formatting per locale. |
| `strings.ts`, `locales/*.ts` | UI text: `tr`, `en` in strings.ts; `es` in locales/. `Strings` type makes a missing key a type error. |
| `shared-inbox.ts` | One-shot hand-off of shared text between screens. |

## State and storage

- UI state lives in React hooks; there is no global state library. Language is a React context (`use-language.tsx`). The recent trips and the widget note are module-level stores shared by all screens (D-017).
- AsyncStorage keys (local, not secret): `recent-trips` (JSON list, parsed defensively by `history.parseRecent`), `language`, `tutorial-seen`, `widget-trip` (whether the widget may hold a trip: `1` maybe, `0` no, missing = unknown; no trip data).
- In-memory: the route cache (`routing.ts`) and the shared-inbox text. On iOS, `expo-sharing` also keeps shared text in the App Group until `handle-share` has read it.
- Phone backups can copy stored data (read from source, not tried). Android: everything, because Auto Backup is on (D-019). iOS: only the App Group (widget data and unread shared text), because AsyncStorage excludes itself.
- The widget gets its data pushed from the Forecast screen: `showTripOnWidget(widgetTimeline(...), clears)` in `use-widget-trip.ts`, the only file that may call `src/widgets/update.ts` (D-016). It saves the note `1` before it writes the widget. If there is no note at start, it empties the widget once.
- "Clear history" (`use-clear-history.ts`) empties the widget, saves the note `0`, then deletes `recent-trips`. Both parts run even if one fails, and a failure is shown. The Forecast screen takes `widgetClears()` before planning, so a trip planned before a clear is never written again.
- Before the first trip and after a clear, the widget shows `EMPTY_WIDGET`, which a build step of `expo-widgets` embeds. That step does not resolve `@/`, so widget files must use relative imports. In an incremental Android build, Gradle does not notice changed widget sources; use a clean build for a release.

## Platform matrix

| Concern | iOS | Android | Web |
| --- | --- | --- | --- |
| Routing | Apple MapKit (native module) → Google → OSRM | Google (with key) → OSRM | Google (with key) → OSRM |
| Map | Apple Maps (`react-native-maps`) | Google Maps; needs `GOOGLE_MAPS_ANDROID_API_KEY` in a dev build (`mapAvailable` check) | Leaflet + OSM tiles (`route-map.web.tsx`) |
| Time picker | day chips + 15-min stepper (`trip-planner.tsx`); VoiceOver reads the new value itself | same; TalkBack gets an explicit announcement (not yet tried on a device) | same as Android |
| Share into app | share extension (expo-sharing) | `text/plain` share intent | — |
| Widget | SwiftUI (`trip-widget.ios.tsx`) | Jetpack Compose (`trip-widget.android.tsx`) | no-op (`update.web.ts`) |
| Privacy policy link | in-app browser (`expo-web-browser`) | same | new tab (`Linking`) |
| Native config | `app.json` `ios` (including the privacy manifest reason for the App Group, KI-27), `app.config.js` (team id) | `app.json` `android`, `app.config.js` (maps key, `configChanges`, see D-012) | `app.json` `web` |

Native folders (`ios/`, `android/`) are generated (CNG); configure them through `app.json` and `app.config.js` only.

A modal's pressable backdrop is a sibling behind its content, never its parent: as a parent, it hides the content from the iOS accessibility tree (`app-header.tsx`). For a yes/no question use `ConfirmDialog`; `Alert` with buttons does nothing on web.

`accessibilityRole="alert"` alone does not make a screen reader speak an error. On Android, put the text in a `View` with `accessibilityLiveRegion="polite"` and `collapsable={false}` (without it, React Native may drop the view and the setting); on iOS, call `announceForAccessibility`. Example: `privacy-link.tsx`. Taken from the React Native source; TalkBack and VoiceOver have not confirmed it yet.

## Error handling

Network calls go through `http.request` (timeout, abort). Expected failures throw `UserError(key)`; screens show `errorMessage(error, t)`: one sentence in the user's language, with a retry path (UX spec "States and errors"). Route provider failures fall through to the next provider.

## Privacy policy pages

`docs/site/privacy/{tr,en}/index.html` are plain HTML pages with one shared `style.css`. `.github/workflows/pages.yml` publishes `docs/site/`, and nothing else, from `main` (D-014). What must change together with them: KI-24.

## Configuration and keys

| Variable | Where | Public? |
| --- | --- | --- |
| `EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY` | `.env` → bundled | yes: restrict to Routes API, set quotas |
| `EXPO_PUBLIC_FEEDBACK_FORM_URL` | `.env` → bundled | yes |
| `GOOGLE_MAPS_ANDROID_API_KEY` | `.env` → `app.config.js` → native config | in the APK: restrict to the app |
| `APPLE_TEAM_ID` | `.env` → `app.config.js` | not secret |
