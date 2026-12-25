# Known issues and technical debt

Accepted limitations, open product questions and debt, so nobody rediscovers them. Add an entry when a MINOR finding or a coverage gap is accepted; remove it in the task that fixes it. Workflow limitations are in [docs/sdlc/README.md](../sdlc/README.md#limitations).

| ID | Area | Issue | Impact | Next step |
| --- | --- | --- | --- | --- |
| KI-1 | Docs | The PRD (2026-12-15) is out of date: it lists Android as "later" (now required, D-004) and Arabic among the languages (removed, D-005). | Agents reading the PRD can get wrong requirements; decisions.md wins. | A stakeholder updates `docs/HavaTakip-PRD.docx`. |
| KI-2 | Docs | The UX spec describes a time sheet with Now / Leave / Arrive tabs and a date-time wheel, and 7 languages. The Plan screen now has an inline planner with day chips and a 15-minute stepper (`src/components/trip-planner.tsx`), and there are 6 languages. | Same as KI-1 for UX questions; the code is the source of truth. | A stakeholder updates `docs/HavaTakip-UX-Flow-Spec.docx`. |
| KI-3 | Accessibility | The time stepper's TalkBack announcement has not been tried on an Android device (comment in `trip-planner.tsx`). VoiceOver was checked on an iPhone. | Possible double or missing announcement on Android. | Check with TalkBack on the emulator. |
| KI-4 | Services | OSRM, Photon and Open-Meteo free servers are for development and low use (README "Servisler"). | Rate limits or terms problems after release. | Review terms and limits before a store release. |
| KI-5 | Routing | On an iPhone with a Google key, an impossible route (e.g. across the sea) sends one Apple, one paid Google and one OSRM request per new quarter hour (D-003, README). | Small paid-API cost. | Accepted for now. |
| KI-6 | Dependencies | `react-native-reanimated` and `react-native-worklets` are installed, but nothing in `src/` or `modules/` imports them. | Larger install; confusing for agents. | Check whether a dependency (e.g. Expo Router or gesture handler) needs them before removing; track L because it is a dependency change. |
| KI-7 | Product | PRD open questions: who reviews the machine translations (es, fr, hi, zh); targets for the success metrics. | Translations may read oddly; no measurable success targets. | Stakeholders decide. |
| KI-8 | Testing | No automated UI, navigation or end-to-end tests (see [testing.md](testing.md)). | UI regressions are caught only by manual device checks. | Keep logic in `src/lib/`; consider a UI test stack later (track L). |
| KI-9 | Android | Map marker labels (`src/components/route-map.tsx`) are plain `Text` and may keep the old size after a font size change (D-012). Not checked: the test build had no Maps key. | Labels too small or large until the map is redrawn. | Check in a build with a Maps key; if needed, add the same `key` as in `ThemedText`. |
| KI-10 | Navigation | If the forecast screen's error message is showing and a new trip link opens, the message stays until "Try again" (seen on the emulator). | Rare: it needs an unexpected rendering error first. | Accepted; reset the boundary when `trip` changes if it ever matters. |
