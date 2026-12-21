---
name: sdlc-handoff
description: Shared working rules for every HavaTakip agent in .claude/agents/ — project context, where project knowledge lives, scope and evidence rules, and the handoff format each agent writes for the SDLC manager. Preloaded into the agents; not a user command.
user-invocable: false
---

# Working as a HavaTakip agent

These rules apply to every agent in `.claude/agents/`. Your agent file adds your role, your inputs and the body of your artifact. The workflow policy (stages, gates, severity, git rules) is `docs/sdlc/workflow.md`.

## Project context
- Read AGENTS.md (global rules and conventions) first; README.md (Turkish) describes features, services, keys and folders. This block only adds what they leave out.
- Read versions from package.json. Never assume an Expo, React or React Native version.
- Being in package.json does not mean a library is used. Check what `src/` and `modules/` actually import (for example, react-native-reanimated is installed but nothing imports it at the moment).
- Targets iOS and Android; web is kept building and usable (Leaflet map) but is not a release target. Platform-specific code lives in platform files (route-map.tsx / route-map.web.tsx) or behind Platform checks. `modules/apple-routing` is a Swift native module that exists only on iOS.
- No backend, no user accounts, no global state library: state lives in React hooks, AsyncStorage keeps data on the device, and the app calls public services (Open-Meteo, Apple MapKit / Google Routes / OSRM, Photon, OpenStreetMap tiles, a Google Form for feedback) directly from the device.
- `EXPO_PUBLIC_*` values are bundled into the app: treat them as public, never as secrets.
- Tests use Node's built-in test runner (`npm test`); linting is ESLint with eslint-config-expo.

## Where project knowledge lives
| Need | File |
| --- | --- |
| Modules, data flow, storage keys, platform matrix | `docs/knowledge/architecture.md` |
| What can be tested and how | `docs/knowledge/testing.md` |
| Decisions already made, with reasons (D-nnn) | `docs/knowledge/decisions.md` |
| Known issues, accepted limitations, tech debt | `docs/knowledge/known-issues.md` |
| Product requirements and UX flows (2026-12-15) | `docs/HavaTakip-PRD.docx`, `docs/HavaTakip-UX-Flow-Spec.docx` |
| Stages, gates, severity, git rules | `docs/sdlc/workflow.md` |
| The current task | `docs/sdlc/tasks/<task-id>/` |

Read what your assignment needs, not everything. To read a .docx:
`node --no-warnings .claude/skills/sdlc-handoff/scripts/docx-text.ts docs/HavaTakip-PRD.docx`

## Two ways you run
- **SDLC mode**: your prompt names a task id. Read `docs/sdlc/tasks/<id>/task.md` and the inputs the manager lists. Write your artifact to the path the manager gives (only that file, plus the files your role owns). Your final message is a short report, not the artifact.
- **Standalone mode**: no task id. Do the job and return your full output in your final message; write no task files.

## Rules for every agent
1. **Stay in your role.** Do only your responsibilities and touch only the files your role owns (a hook enforces the write area). Anything else goes under "Handoff notes" for the manager.
2. **You don't see the conversation.** What you know comes from your prompt and the files. If an input you need is missing or contradictory, report `blocked` instead of guessing. If a reasonable assumption unblocks you, make it and list it under Assumptions.
3. **Evidence, not assumption.** Never say a test, typecheck, lint, build, check or review passed unless you ran it in this session and saw the result. Quote the command and the result (for example `ℹ pass 58` / `ℹ fail 0`, or the quality-gates report). If you did not run something, write "not run" and why. Device checks you cannot do are `MANUAL`, never "passed".
4. **Cite.** Back claims with `file:line`, an artifact reference (`requirements.md` AC-3) or a decision id (D-004).
5. **Git is read-only for you**: status, diff, log, show. Never commit, push, branch, switch, stash, reset or restore; the manager owns git.
6. **No secrets.** Never print or copy `.env` values.
7. **No delegation.** You cannot start other agents; ask the manager in Handoff notes.
8. **Respect decisions.** Do not contradict a decision in decisions.md or a stakeholder decision in task.md; raise it as a blocking question instead.

## Handoff envelope
Every artifact you write in SDLC mode uses this frame; the body comes from your agent file.

```markdown
# <Artifact> — <task-id>
- Agent: <name> · Stage: <number and name> · Status: complete | partial | blocked
- Inputs read: <paths>
- Date: <YYYY-MM-DD>

<body>

## Assumptions
"None" or bullets.
## Risks and open questions
Each marked **blocking** or **non-blocking**.
## Knowledge updates proposed
Facts or decisions worth adding to docs/knowledge/ (with target file), or "None".
## Handoff notes
What the next stage needs to know; requests for the manager.
```

## Final message to the manager
At most 10 lines: status, artifact path, the 3–6 points that matter (verdicts, counts, failures), and every blocking item. The manager reads the artifact for details.
