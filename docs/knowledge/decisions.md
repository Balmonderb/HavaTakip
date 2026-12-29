# Decisions

Lasting technical, product and process decisions, with the reasons. Agents must not contradict an active decision without raising it with the stakeholders (workflow §5). To change one, add a new entry that supersedes it and mark the old one; never rewrite history.

Format: **D-nnn Title** · status (active / superseded by D-nnn) · date · decided by · source.

---

### D-001 No backend: the device calls public services directly
Active · 2026-12 (project start) · project owners · README, PRD non-goals

- **Context**: free to use and free to run; no accounts or sync (PRD non-goals).
- **Decision**: no server. The app calls Apple MapKit / Google Routes / OSRM, Open-Meteo, Photon, map tiles and a Google Form from the device. State stays in React hooks and AsyncStorage.
- **Consequences**: no secret can be kept (see D-002); free public servers have usage limits (README "Servisler"); there is no server-side analytics.

### D-002 `EXPO_PUBLIC_*` values are public
Active · 2026-12-19 · PR #4 (author Baran) · AGENTS.md platform rule 4, README

- **Decision**: anything in `EXPO_PUBLIC_*` ships in the app bundle. Keys there are restricted in the provider console (API restriction, quota, budget alert), never treated as secrets. If a truly secret key were needed, that would be an architecture change (it would need a backend, D-001).

### D-003 Routing order: Apple → Google → OSRM
Active · 2026-12-20 · Erbey Polat (commit d3b4d5b), merged with PR #2 · README "Haritalar'dan rota paylaşma"

- **Context**: Apple MapKit is free and keyless on iPhone; Google Routes is paid above the free tier and needs a key; OSRM is free but ignores avoid choices.
- **Decision**: `fetchRoute` tries Apple (iOS native module), then Google (if a key is set), then OSRM. `supportedAvoid` follows the first router.
- **Consequences**: on an iPhone with a Google key, an impossible route costs one Apple, one paid Google and one OSRM request per new quarter hour; "avoid ferries" is dropped on Apple (README documents both). The commit noted the order was still under discussion on PR #2; record a new decision if it changes.

### D-004 iOS and Android are both release targets; web keeps building
Active · 2026-12-19 · PR #4 (author Baran) · AGENTS.md "Platform conventions"

- **Supersedes** the PRD (2026-12-15) line "iPhone first … Android may follow later".
- **Decision**: the app must work on iOS and Android. Web is kept building and usable (Leaflet map) but is not a release target. Platform conventions 1–7 in AGENTS.md apply to every change. Android is tested on Windows with the emulator, iOS on a Mac.
- **Consequences**: changes touching platform behavior list device checks for both platforms in the PR and are checked on both before merging.

### D-005 Arabic removed from the languages
Superseded by D-013 · 2026-12-20 · Erbey Polat (commit d3b4d5b), merged with PR #2 · README "Dil"

- **Supersedes** the PRD's language list (7 languages including Arabic).
- **Decision**: supported languages are tr, en, es, fr, hi, zh. Users who had picked Arabic fall back to the phone language.
- **Reason**: not stated in the commit. The PRD lists right-to-left layout as a later release, so Arabic could not be shown correctly yet. Confirm and update this entry if the reason was different.

### D-006 Logic in `src/lib/`, tested with Node's test runner
Active · 2026-12-19 · PR #4 (author Baran) · AGENTS.md platform rule 1, `package.json` test script

- **Decision**: business logic is plain TypeScript in `src/lib/` without React Native imports, tested with `node --test` (no Jest). See [testing.md](testing.md).
- **Consequences**: UI behavior is verified manually on devices; keep components thin.

### D-007 SDLC workflow with a manager and six specialist agents
Active (pending stakeholder review of the pull request) · 2026-12-21 · requested by Baran; designed by Claude as manager · [docs/sdlc/](../sdlc/README.md)

- **Context**: Claude Code (2.1.353) subagents start with fresh context, return only a final message, and cannot rely on spawning further subagents. Agent teams are experimental.
- **Decision**: the main session is the single orchestrator (the `sdlc` skill). There are six specialist subagents: requirements-analyst, mobile-architect (architecture and planning), software-developer, qa-engineer, code-reviewer (code and security), docs-release-engineer. Work passes between them through committed task folders (`docs/sdlc/tasks/<id>/`) with a shared handoff frame (`sdlc-handoff` skill, preloaded into every agent).
- **Alternatives**: a manager *subagent* (rejected: it could not reliably delegate, and it would hide progress); the `agent` setting to make every session the manager (rejected: it replaces the system prompt for all work, including questions); agent teams (rejected: experimental, higher token cost); a separate technical-planner agent (rejected: it would re-read the same code as the architect; planning is part of the architect's output).
- **Consequences**: the manager's context grows with long tasks (mitigated: agents return short reports and the manager reads files). Agents see only what the task folder and prompt give them.

### D-008 Enforce rules with hooks, record evidence with scripts
Active (pending stakeholder review) · 2026-12-21 · Claude as manager, for Baran's request · `.claude/settings.json`, `.claude/hooks/`

- **Decision**: `git-guard.ts` (project PreToolUse hook) blocks force-push, pushes and commits to main, destructive resets and EAS build/submit/update for every Claude session in the repo. `path-guard.ts` (agent frontmatter hook) limits each agent's writes to its own area. `run-gates.ts` produces the check evidence with real exit codes. All three are tested in `tests/sdlc-tooling.test.ts`.
- **Consequences**: a blocked action has to be run by a person in their own terminal. The guards inspect commands and Write/Edit calls; an agent could still write files through a shell command, so the role instructions remain the first line of defense.

### D-009 Project knowledge lives in the repository
Active (pending stakeholder review) · 2026-12-21 · Claude as manager, for Baran's request · this folder

- **Context**: the stakeholders use different machines; Claude's auto memory and the agent `memory:` field are per machine or unreviewed.
- **Decision**: lasting knowledge goes in `docs/knowledge/` (and AGENTS.md for rules every session needs), changed through the workflow and reviewed in pull requests. Agents propose updates in their handoff; the docs agent applies the accepted ones. Agent `memory:` is not used.

### D-010 AGENTS.md is the only instructions file; no CLAUDE.md
Active · 2026-12-21 · Claude as manager · Claude Code memory docs

- **Reason**: Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`. One file also serves other AI tools. Adding a CLAUDE.md would silently drop AGENTS.md unless it imports it (`@AGENTS.md`).

### D-011 Light lane for trivial changes
Active · 2026-12-22 · proposed by balmonderb (PR #9 review), agreed by Baran · [workflow §2](../sdlc/workflow.md#light-lane)

- **Context**: track S still takes a task record and an agent review; for a test-only or comment-only change that cost more than the change.
- **Decision**: tests-only, comment-only, typo/copy and one-line no-behavior config changes may skip the task record and G6; the automated checks still run, the PR states why the change qualifies, and the stakeholder's PR review replaces G6. Changes to `.claude/`, app logic, dependencies, `app.json`, permissions or privacy never qualify, nor anything that could weaken the checks (removing or loosening tests, test infrastructure, lint, typecheck or test configuration).
- **Alternatives**: always track S (rejected: overhead for trivial work); stakeholder waivers case by case (rejected: the rule would be applied unevenly).

### D-012 Android applies font and display size changes without restarting the activity; text follows the text size on iOS too
Active · 2026-12-25 · approved by Baran; iOS part 2026-12-28, approved by Baran and balmonderb · tasks: [Android](../sdlc/tasks/2026-12-25-android-release-defects/task.md), [iOS](../sdlc/tasks/2026-12-29-ios-text-size/task.md)

- **Context**: changing the font or display size while the app was open restarted it on the first screen and lost the plan.
- **Decision**: `withSizeChanges` in `app.config.js` adds `fontScale|density` to the main activity's `configChanges`. React Native does not resize text inside the `Stack` by itself, so `ThemedText` and the map marker labels are remounted with `key={useTextSizeKey()}` on Android and iOS, and the tutorial, feedback and language menu modals with `key={scale}` on Android only (for the display size). On iOS the key is also on the whole `Marker`, because a marker there grows with its content but never shrinks, which moves the label off its point. The text key comes from `TextSizeProvider` (`src/components/text-size-provider.tsx`): an invisible text outside the `Stack`, which React Native does re-measure; when its size changes, the key changes. On web the provider does nothing and the key stays 0.
- **Revised** 2026-12-27: the key was `useWindowDimensions().fontScale` at first. React Native 0.88.2 updates that value only when the app returns to the foreground, and sometimes before the new size is applied, so texts kept the old size or were remounted too early.
- **Revised** 2026-12-29: the text key was on Android only at first. On iOS most text also kept its old size while the app was open, and the same fix worked on the simulator. Why iOS keeps the old size was not investigated.
- **Alternatives**: save and restore the form (rejected: larger, needs new storage); a native listener for the setting (rejected: new native code for something the layout already shows).
- **Consequences**: use `ThemedText` for text on screens; a plain `Text` can keep its old size unless it gets the same `key`. A new modal needs `key={scale}` and `onShow={useModalStatusBar()}`; without the second, its status bar icons are white on white on Android 12–14 in the light theme. The fix fails silently if React Native stops re-measuring text outside the `Stack`: after React Native upgrades, recheck the font and display size on Android and the text size on iOS, each once with the app on screen and once in the background. On iOS also check that the map labels sit on their points after going to the largest size and back.

### D-013 Only Turkish, English and Spanish
Active · 2026-12-29 · proposed by Baran, agreed by balmonderb on PR #12 · [task](../sdlc/tasks/2026-12-29-three-languages/task.md)

- **Supersedes** D-005 (six languages). Arabic stays removed.
- **Context**: every new text had to be translated and checked in six languages, and four of them (es, fr, hi, zh) were machine translations without a native reviewer (KI-7).
- **Decision**: supported languages are tr, en and es. French, Hindi and Chinese are removed.
- **Reason**: less text to translate and check; only Spanish still needs a native reviewer.
- **Alternative**: keep all six (rejected for the reason above).
- **Consequences**: someone who had chosen a removed language gets the first supported language in the phone's list, or English, until they choose again (`src/hooks/use-language.tsx`). The removed texts can be restored from git (`git show a22f3ce:src/lib/locales/fr.ts`, also `hi.ts` and `zh.ts`); texts added later would still need translating.
