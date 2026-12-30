---
id: 2026-12-30-apple-weather
title: Apple Weather on iPhone, Open-Meteo on Android and web
type: feature
track: L
stage: 2 requirements
status: waiting-stakeholder
branch: feature/apple-weather
base: main
requested_by: balmonderb
created: 2026-12-30
updated: 2026-12-30
---

# Apple Weather on iPhone, Open-Meteo on Android and web

## Objective
Decide whether, and how, the iPhone app should take its forecasts from Apple Weather (WeatherKit), so that the free Open-Meteo limits and non-commercial terms (KI-4) do not hold back a release. Android and web keep Open-Meteo.

## Request
> balmonderb, 2026-12-30: "can ı use apple weather for the apps?"

> balmonderb, 2026-12-30: "İf I choose apple weather for the apps in ios system, what will ı do for andorid system ?"

> balmonderb, 2026-12-30, after the proposal "Apple Weather on iPhone, Open-Meteo stays on Android and web" in a separate draft PR with documents only: "yes we can open a new branch for the topic"

This starts the requirements. It is not yet a decision to build it: both stakeholders decide at G1.

## Track
L: a new service with its own terms and cost, native iOS code, an entitlement, a change to what the privacy policy says, and a change around D-001.

## Baseline
`lint PASS, typecheck PASS, test PASS (112 tests: 112 pass, 0 fail)` at `ea7f68f`.

## Stage board
| Stage | Owner | Status | Artifact |
| --- | --- | --- | --- |
| 1 Intake | manager | done | task.md |
| 2 Requirements | requirements-analyst | done, waits for G1 answers | requirements.md |
| 3–4 Design and plan | mobile-architect | – | design.md |
| 5 Implementation | software-developer | – | implementation.md |
| 6 Testing | qa-engineer | – | test-report.md, checks.md |
| 7 Review | code-reviewer | – | review.md |
| 8 Documentation | docs-release-engineer | – | release.md |
| 9 Release readiness | docs-release-engineer, manager | – | release.md, checks.md |

## Quality gates
| Gate | Result | Evidence | Date |
| --- | --- | --- | --- |
| G1 Requirements ready | waiting | requirements.md is complete; Q1 to Q5 need answers from both stakeholders | 2026-12-30 |
| G2 Design ready | – | | |
| G3 Implementation complete | – | | |
| G4 Automated checks pass | – | | |
| G5 Acceptance verified | – | | |
| G6 Review clear | – | | |
| G7 Docs updated | – | | |
| G8 Ready for review | – | | |

## File ownership
Set at G2.

## Facts gathered at intake (2026-12-30)
Read from the providers' pages on this date unless marked otherwise.

| | Open-Meteo, free | Apple WeatherKit |
| --- | --- | --- |
| Limit | 600 a minute, 5,000 an hour, 10,000 a day, 300,000 a month; "by IP addresses and application" ([terms](https://open-meteo.com/en/terms)) | 500,000 calls a month per Apple Developer Program membership; 1 million costs US$49.99 a month ([WeatherKit](https://developer.apple.com/weatherkit/get-started/)) |
| Use | Non-commercial only; apps with ads or subscriptions count as commercial | No rule about ads found on those pages; license details are in requirements.md |
| Forecast | 16 days; the app offers 14 | 10 days, hourly |
| Platforms | All | Swift from iOS 16; a REST API for others |
| Credit | Required (CC BY 4.0); shown today | Apple Weather mark and legal link |

The requirements stage checked more facts, including call counting and the WeatherKit fields. requirements.md, "Facts and sources", lists what is verified and what is not.

The app checks 3 to 25 points per trip, about one every 30 minutes (`src/lib/geo.ts`).

## Decisions
| # | Decision | By | Date | Recorded in decisions.md? |
| --- | --- | --- | --- | --- |
| 1 | Separate task and pull request, not part of the theme (PR #12) | balmonderb | 2026-12-30 | no (task only) |
| 2 | Documents first; no app code before both stakeholders approve the requirements | balmonderb | 2026-12-30 | no (task only) |
| 3 | S1: same provider as the link, alternatives, user confirms, route is locked | balmonderb; Baran asked | 2026-12-30 | after Baran's answer |
| 4 | S2: Google map and Google cost on iPhone for Google links, with a daily quota | balmonderb; Baran asked | 2026-12-30 | after Baran's answer |
| 5 | S3: paid Open-Meteo for weather on Android | balmonderb; Baran asked | 2026-12-30 | after Baran's answer |
| 6 | S4: a small server. Changes D-001, so Baran must agree, and the privacy policy must be updated | balmonderb; **not valid without Baran** | 2026-12-30 | new decision that revises D-001, after Baran's answer |
| 7 | S5: (a) warning and user confirmation for Apple links on Android, first version only | balmonderb; Baran asked | 2026-12-30 | after Baran's answer |
| 8 | S6: iPhone first, then Android | balmonderb; Baran asked | 2026-12-30 | after Baran's answer |

## Risks and blockers
- Overlaps with open work: PR #12 (result screen, weather icons, widgets) and PR #17 (privacy policy and its tests). Proposed order: code starts after both are merged.
- WeatherKit cannot be tested without a paid Apple Developer membership.

## Open questions
S1 to S6 in architecture-research.md come first. balmonderb answered Q1 (now), Q2 (not decided, keep every model open) and Q4 (will open the membership), and S1 to S6 (see Decisions); Baran has not answered. requirements.md still assumes a free app with free Open-Meteo as the fallback, so it must be revised after the answers.

Earlier note: Q1 to Q5 in requirements.md, all blocking. Q1 (build now, later or not at all) and Q2 (ads or subscriptions) come first; if Q1 is "later" or "no", the others can wait.

## Stakeholder feedback
| Date | From | Feedback (verbatim) | Evaluation | Routed to |
| --- | --- | --- | --- | --- |
| 2026-12-30 | balmonderb | "I think we can use the apple weather application on apple. Android is also suitable for this and we urgently need to lay a foundation to start making money and start working. Likewise, we must bring precision to the map distortions and determine which subshapes and which ones we will use." | Q1: build it now. Q2: the app should earn money; ads or subscriptions not chosen yet. Then the free Open-Meteo service is not allowed, also not as the fallback (FR-2, FR-15, Q5) or on Android. The map part is not clear yet; balmonderb is asked. Baran has not answered | Stage 2, after the answers |
| 2026-12-30 | balmonderb | "Hard requirement: whichever map app the user planned the route in (Google Maps or Apple Maps), the route our app shows and uses for the weather must be the same route the user chose." Also: no Apple membership yet, will open one; the money model is not decided, keep ads, subscription, one-time price and free open; research only, for both platforms, in simple Turkish | Scope grows from weather to routes, maps and search on both platforms. A full guarantee is not possible, because the links hold no route line; architecture-research.md proposes the closest way | architecture-research.md; then requirements.md is revised after S1 to S6 |
| 2026-12-30 | balmonderb | "S1 yes. S2 yes, with a daily quota. S3 yes. S4 yes, but it changes decision D-001, so Baran must agree and the privacy policy must be updated. S5 (a) in the first version. S6 yes. Also ask Google and Apple about the two open terms questions [...] or tell me exactly whom and what to ask. I'll collect the 20 test links with screenshots" | Recorded as decisions 3 to 8. The questions must come from the account owner, so terms-questions.md has the contact and the text | requirements.md revision after Baran's answer |

## Activity log
- 2026-12-30 manager: task created on branch `feature/apple-weather` (track L).
- 2026-12-30 requirements-analyst: requirements.md written. Recommendation: do not build now; keep Open-Meteo while the app has no ads or subscriptions.
- 2026-12-30 manager: requirements checked; balmonderb agreed to a draft pull request with the questions for Baran.

- 2026-12-30 manager: draft PR #18 opened. balmonderb answered Q1 (now) and part of Q2 (earn money); see Stakeholder feedback.

- 2026-12-30 manager: architecture-research.md written (routes, maps, weather, search, costs, terms). Pushed to PR #18 with S1 to S6 for Baran, as balmonderb asked.

- 2026-12-30 manager: balmonderb's answers to S1 to S6 recorded; terms-questions.md written, not sent.

## Remaining manual steps
- [ ] Both stakeholders answer S1 to S6, then the revised requirements (G1)
- [ ] Route test with about 20 real shared links (balmonderb collects them; no membership needed). Keep the links and screenshots out of the public repository
- [ ] Send the questions in terms-questions.md to Google and Apple (balmonderb)
- [ ] Update the privacy policy for the server and the new services, before a release with them
- [ ] Apple Developer membership (balmonderb), then the Apple Weather test

## Retrospective
Filled in at stage 9.
