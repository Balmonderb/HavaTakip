# Release — 2026-12-25-android-release-defects
- Agent: manager (decision 2 in task.md) · Stage: 8–9 · Status: complete
- Date: 2026-12-25

## Documentation
Updated: architecture.md, decisions.md (D-012), known-issues.md (KI-10 to KI-14), testing.md. README: no change, setup and services stay the same.

## Pull request text
**Fix Android place search, link crash and system bar issues**

Fixes five defects found in the release build on Android 17:
- Place search failed because Photon refuses Android's default User-Agent. Requests now send `HavaTakip/<version>` on iOS and Android.
- A malformed `havatakip://result` link closed the app. The link is validated, and the forecast screen has an error boundary.
- "Skip" and "Close" lay under the status bar.
- Status bar icons were invisible in the light theme, and on Android 14 also in the tutorial, feedback and language windows.
- Changing the font or display size restarted the app and lost the plan.

Text on the screens and on the map now follows the Android font size right away (D-012).

Native change: `fontScale|density` in `configChanges`, through `app.config.js`. A new native build is needed. No new permission, dependency or text.

Task record: `docs/sdlc/tasks/2026-12-25-android-release-defects/`. Checks: checks.md. Platform checks: the open list in test-report.md.
