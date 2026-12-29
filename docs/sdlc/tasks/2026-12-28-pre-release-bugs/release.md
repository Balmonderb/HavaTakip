# Release — 2026-12-28-pre-release-bugs
- Agent: manager (decision 1 in task.md) · Stage: 8–9 · Status: complete
- Date: 2026-12-29

## Documentation
Updated: architecture.md (search, routing, suggestions, missing data, widget build), known-issues.md (KI-18 to KI-21). README: no change, setup and services stay the same.

## Pull request description
Title: **Fix five bugs found in the store readiness check**

```markdown
## What changed

- **Late arrival:** with "Arrive by", the app no longer suggests a departure that arrives too late, also after a suggestion has been applied.
- **Impossible routes:** a start or end more than 25 km from a road gives "No drivable road" instead of a made-up route (New York to Ankara was 4,580 km). This covers routes from OSRM.
- **Wrong place:** a city comes before the province of the same name (Manisa, Izmir), and provinces and states are marked "Region". Repeated rows are gone.
- **Widget:** added before the first trip, it shows "Plan a trip" instead of an error. The build step that embeds this text does not resolve `@/` imports.
- **Safety:** missing rain, snow or wind data is never shown as good weather. The forecast screen says that forecasts can be wrong, and the guide says what the app does not know. The guide scrolls if its text does not fit.

New texts in all 6 languages; es, fr, hi and zh need a native check. No new dependency, permission or service. The widget fix needs a new native build.

**Tested:** release build on an Android 17 emulator, before the merge of PR #13 into this branch.
**Not tested:** iOS, real phones. Missing weather data is covered by unit tests only.

Task record: `docs/sdlc/tasks/2026-12-28-pre-release-bugs/`

## Checks

See `checks.md` in the task record.

## Verify on each platform

The iOS and Android checklists are in `test-report.md`.
```

## Notes for the release
- Make a clean Android build. An incremental one can keep an old widget.
- PR #12 (sunset theme) changes the same screens and widgets. Keep the relative widget imports, the fallback inside the widget function and the forecast notice there.
