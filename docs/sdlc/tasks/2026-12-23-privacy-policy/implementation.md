# Implementation — 2026-12-23-privacy-policy
- Agent: software-developer · Stage: 5 Implementation · Status: partial (T-1 complete; T-2 to T-7 not started)
- Inputs read: task.md, design.md (section 3, plan task T-1), requirements.md (FR-21, FR-23, AC-18, AC-22, AC-23, AC-31), docs/knowledge/testing.md, installed source of expo and react-native
- Date: 2026-12-29

## Summary
**T-1: request settings and short links**
- `src/lib/http.ts`: `withUserAgent` is now `withAppSettings`. Every request through `request()` has `credentials: 'omit'` and `cache: 'no-store'`, on phones and web. When a User-Agent is set (phones), it also carries the header `Cache-Control: no-store`. On web no header is added, because of CORS. A caller cannot override these settings; no caller tries to.
- `src/lib/maps-link.ts`: `toMapsUrl` refuses `goo.gl` addresses whose path does not start with `/maps/`. They are never requested and give the "no Maps link" error. If the shared text also holds a valid Maps link, that one is used.

Checked in the installed source, not on a device:
- On phones, `fetch` is Expo's, not React Native's, unless `EXPO_PUBLIC_USE_RN_FETCH` is set (`expo/src/winter/runtime.native.ts`). The repository files searched (`app.json`, `app.config.js`, `package.json`, `src/`, `README.md`) do not set it.
- Expo's `fetch` passes `credentials` and the headers to native code and does not pass `cache` (`expo/src/winter/fetch/fetch.ts`, `nativeRequestInit`). So the header is needed.
- With `omit`, iOS sets `httpShouldHandleCookies = false` (`ExpoURLSessionTask.swift`) and Android uses `CookieJar.NO_COOKIES` (`NativeRequest.kt`).

## Changed files
| File | Change | Task |
| --- | --- | --- |
| `src/lib/http.ts` | no cookies, no HTTP cache; comments | T-1 |
| `src/lib/maps-link.ts` | only `goo.gl/maps/` short links | T-1 |
| `tests/http.test.ts` | two tests extended, one new | T-1 |

## Tests added or updated
| Test | Proves |
| --- | --- |
| `her servise giden istek … cerezsiz ve onbelleksizdir …` (extended) | AC-22: all six services get `credentials: 'omit'` and `Cache-Control: no-store`; method, body, User-Agent and the callers' headers are unchanged. The exact-header expectation changed, as AC-18 allows |
| `kimlik ayarlanmamissa (web) … cerezsiz ve onbelleksiz gider` (extended) | AC-23: both options are set; no `Cache-Control` or `User-Agent` header |
| `goo.gl linklerinden yalnizca /maps/ ile baslayanlar acilir` (new) | AC-31: other `goo.gl` links send no request and give `noMapsLink`; `goo.gl/maps/abc` is opened |

Run against the old `http.ts` and `maps-link.ts` (in a scratch copy), these three tests fail and the other two in the file pass: `ℹ pass 2`, `ℹ fail 3`.

## Deviations from the plan
None.

## Checks run
### Automated checks (T-1)

- Commit: `474fb98` on `privacy-policy`
- Uncommitted changes: 3 uncommitted file(s) included: src/lib/http.ts, src/lib/maps-link.ts, tests/http.test.ts
- Run at: 2026-12-29T13:04:53.876Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 1.2s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.2s | no errors |
| test | `npm test` | PASS | 0 | 0.6s | 93 tests: 93 pass, 0 fail |

**Overall: PASS**

## Platform notes
All device checks are MANUAL and have not been run.
- iOS and Android: no cookies or cached responses after normal use (AC-25); Google and Apple short links still give the same stops, also from the EU, and feedback still arrives (AC-26). On Android this has only been checked in source code.
- Web: search, route and weather work without a CORS error (AC-28).

## Assumptions
None.

## Risks and open questions
- **non-blocking:** if `EXPO_PUBLIC_USE_RN_FETCH` is ever set, React Native's fetch polyfill adds a `_=<time>` parameter to GET addresses because of `cache: 'no-store'`. Do not set it without checking the services.
- **non-blocking:** cookies and cached responses from older builds stay on the phone until reinstall (already in requirements.md).

## Knowledge updates proposed
None beyond those already listed in design.md.

## Handoff notes
- PR #14 does not change the three files of T-1, so no conflict is expected there.
- T-2 to T-7 add their sections to this file.
