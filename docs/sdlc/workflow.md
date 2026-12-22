# HavaTakip SDLC workflow

The standard process for every change to HavaTakip's code, configuration, tests or documentation. Questions, explanations and read-only investigation do not need it.

This file is the policy (what must happen). How the manager runs it is in `.claude/skills/sdlc/SKILL.md`; what each agent does is in `.claude/agents/`. Stakeholder guide: [README.md](README.md).

## 1. Roles

| Role | Who | Owns | Writes |
| --- | --- | --- | --- |
| Software Development Manager | the main Claude Code session, using the `sdlc` skill | the whole workflow: intake, delegation, gates, task record, git, stakeholder communication | `task.md`, commits |
| Requirements analyst | `requirements-analyst` agent | requirements, acceptance criteria, impact | `requirements.md` |
| Architect and planner | `mobile-architect` agent | design, alternatives, decisions, task plan with file ownership | `design.md` |
| Developer | `software-developer` agent | code and unit tests for the plan | app code, `implementation.md` |
| QA and test engineer | `qa-engineer` agent | acceptance verification, edge-case and regression tests, device checklist | `tests/`, `test-report.md`, `checks.md` |
| Reviewer and security | `code-reviewer` agent | code, security and compliance review | `review.md` |
| Docs and release | `docs-release-engineer` agent | README, project knowledge, release notes, PR text, readiness | `docs/`, `README.md`, `release.md` |
| Stakeholders | Baran and balmonderb | product decisions, approvals, device testing, push, merge, release | — |

Agents start with no memory of the conversation; the task folder is how work passes between them (section 9). Each agent can only write inside its own area: `.claude/hooks/path-guard.ts` blocks other writes.

## 2. Tracks

The manager picks a track at intake and records why. When in doubt, take the larger track.

| Track | When | Stages |
| --- | --- | --- |
| **S** small | one area, behavior change obvious from the request, no new dependency, no `app.json`/native/permission change, no new screen or flow. Examples: copy fix, small bug with a clear cause, a formatting tweak. | 1, 2 (manager writes short ACs in task.md), 5, 6, 7, 8, 9. Design is skipped with the reason recorded. QA may be done by the manager (run checks, map each AC to evidence) when no new test design is needed. |
| **M** standard | a feature or bug fix touching several files or a user flow | all stages |
| **L** large or risky | new dependency or native code, `app.json`/permissions/privacy change, data leaving the device, a new service or key, a change to a recorded decision, cross-cutting refactor | all stages, plus stakeholder approval at G1 and G2 |
| **D** docs or process only | no code or config change | 1, 8, 9; G4 still runs |

The automated checks (G4) are never skipped. Code review (G6) is never skipped for a code change, on any track; the only exception is the light lane below, where the stakeholder's pull request review takes its place.

### Light lane

For changes too small to need a task record (D-011). A change qualifies only if it is one of:

- tests only: new tests, or stronger assertions in existing ones, in `tests/` (no app code);
- comments only;
- a typo or copy fix in docs, or in a string with no change to its meaning or length class (a wording change that might wrap or truncate on a device is not light);
- a one-line config change with no behavior change and no effect on the checks (an editor setting, a new script alias).

It never qualifies when it touches `.claude/` (agents, skills, hooks, settings: these change how every session works), app logic, a dependency or the lockfile, `app.json`/`app.config.js`, permissions or privacy, or more than one of the kinds above. It also never qualifies when it could weaken the checks: deleting, skipping or loosening a test; changing test infrastructure (`tests/render-hook.ts`, `tests/sdlc-tooling.test.ts`); turning a lint rule down or off; or changing the `lint`, `typecheck` or `test` scripts, `eslint.config.js` or `tsconfig.json`. When in doubt, use track S.

In the light lane:

1. No task folder; the branch rules of section 8 still apply.
2. The automated checks still run (`/quality-gates` without `--out`), and their summary line goes in the pull request.
3. The pull request says "Light lane: <which kind above> — <why it qualifies>".
4. The stakeholder's review of the pull request takes the place of G6. If they disagree that it qualifies, it goes back through track S.

## 3. Stages

| # | Stage | Owner | Input | Output | Gate |
| --- | --- | --- | --- | --- | --- |
| 1 | Request intake | manager | the request | task folder, `task.md`, branch, baseline checks | — |
| 2 | Requirements | requirements-analyst | request, PRD, UX spec, code | `requirements.md` | G1 |
| 3 | Architecture and design (+ planning) | mobile-architect | requirements | `design.md` with task plan | G2 |
| 4 | Development planning | mobile-architect, checked by manager | design | plan section of `design.md`, file ownership in `task.md` | G2 |
| 5 | Implementation | software-developer | design tasks | code, unit tests, `implementation.md` | G3 |
| 6 | Testing | qa-engineer | requirements, design, implementation | tests, `test-report.md`, `checks.md` | G4, G5 |
| 7 | Code review and security | code-reviewer | diff, requirements, design | `review.md` | G6 |
| 8 | Documentation | docs-release-engineer | all artifacts | docs updates, part 1 of `release.md` | G7 |
| 9 | Release readiness | docs-release-engineer, then manager | all of the above | `release.md`, final `checks.md`, status | G8 |

Stages 3 and 4 are one agent call: the architect delivers the design and the plan together, because in this codebase they are tightly linked and a separate planner would re-read the same code.

Stages 6 and 7 run in parallel by default: QA writes only `tests/`, the reviewer writes nothing in the code, and neither waits for the other. The manager reviews QA's test diff at G5.

## 4. Quality gates

The manager checks each gate before starting the stage that depends on it, and records the result and its evidence in the gate table of `task.md`. A gate is PASS only with evidence; "the agent said so" is not evidence.

| Gate | Passes when | Evidence | Approver |
| --- | --- | --- | --- |
| **G1** Requirements ready | every AC is testable and says how it is verified; scope written; blocking questions answered; conflicts with the PRD or decisions resolved | `requirements.md`, answers in task.md | manager; stakeholders on track L or when a question is blocking |
| **G2** Design ready | design follows AGENTS.md conventions and recorded decisions; security and platform impact stated; every task has owned files, order and verification; no file owned by two parallel tasks | `design.md` | manager; stakeholders on track L |
| **G3** Implementation complete | every assigned task done; changed files match the plan or deviations are explained and accepted; developer ran the checks | `implementation.md`, `git diff --stat` | manager |
| **G4** Automated checks pass | lint, typecheck and all tests exit 0 on the current code | `checks.md` from `run-gates.ts` (exit codes, commit) | script result; nobody can override it |
| **G5** Acceptance verified | every `auto` AC has a passing test; every `manual-*` AC has exact device steps; no open bug of severity MAJOR or above | `test-report.md` matrix | manager |
| **G6** Review clear | verdict APPROVE, or every BLOCKER and MAJOR fixed and confirmed by re-review; MINOR and NIT fixed or logged | `review.md` (+ re-review) | manager; stakeholders to accept a MAJOR |
| **G7** Docs updated | README, knowledge and decisions match the change, or "no doc impact" with a reason | `release.md` part 1, diff | manager |
| **G8** Ready for review | G1–G7 PASS (or waived by a stakeholder, recorded) at the final commit; final `checks.md` on the committed code; PR text and manual checklist ready; work committed on the task branch | `release.md`, `checks.md`, `git status` | manager |

### Severity and what blocks

| Finding | Blocks? |
| --- | --- |
| [BLOCKER] crash, data loss, security hole, store rejection risk, broken core flow | always |
| [MAJOR] serious bug risk, bad performance or battery, significant maintainability problem | yes, unless a stakeholder accepts it; the acceptance is recorded as a decision with a follow-up in known-issues.md |
| [MINOR] worth fixing, not urgent | no; fix it if it is in scope and cheap, otherwise log it in known-issues.md |
| [NIT] cosmetic | no |
| Failing test, type error or lint error | always. A failure that is also in the task's baseline run is a known issue the stakeholders must decide on; it is never hidden or skipped |
| Lint warning introduced by the change | no, but fix it |

### Definition of done

An agent can bring a task to **ready-for-review**: G1–G8 pass and only human steps remain. Only stakeholders can make it **done**: device checks on iOS and Android (AGENTS.md rule 7), push, pull request, merge.

Task status values: `active`, `waiting-stakeholder`, `blocked`, `ready-for-review`, `done`, `cancelled`.

## 5. Rework and escalation

- A failed gate sends the task back to the stage that owns the problem: a wrong requirement goes to stage 2, a design flaw to 3, a bug or review finding to 5, a missing test to 6. The manager records each loop in task.md.
- Fixes get a focused re-check: the developer fixes the listed findings; QA reruns the checks; the reviewer re-reviews only those findings and the new diff.
- After **two** failed loops at the same gate, the manager stops and asks the stakeholders, with the history.

**The manager decides alone** (routine, covered by these rules): track, agent order, task split, small design choices inside AGENTS.md conventions, fixing MINOR findings, test approach, commit points.

**The manager asks the stakeholders** before going on:
- a requirement is ambiguous in a way that changes what gets built
- a new dependency, native code, permission or `app.json` change; a new service, key or cost
- anything that sends new data off the device, or changes privacy
- behavior that contradicts the PRD, the UX spec, AGENTS.md or a recorded decision
- removing a feature, language or platform path
- accepting a MAJOR finding, waiving a gate, or a failure present in the baseline
- pushing, opening a pull request, merging, building or releasing

When asking, the manager gives the issue, the options with their advantages and drawbacks, and a recommendation, and asks a question that can be answered in one line.

## 6. Stakeholders and decisions

- Stakeholders: **Baran** and **balmonderb**. Requests and feedback from either are evaluated the same way. The manager records who asked for what in task.md.
- Every request or feedback item is evaluated for: technical feasibility, fit with requirements and recorded decisions, architectural consistency, security, performance and maintainability, complexity, benefits and drawbacks.
- Reasonable and low-risk: incorporate it. A small item (copy, a one-line fix, a value) takes the track S path inside the task: the manager updates the ACs; then developer, checks and a review of the delta. Anything larger goes back to the earliest affected stage.
- Conflicts with standards, decisions or other requirements: neither ignored nor silently built. The manager explains the issue, the advantages, the drawbacks and risks, and a recommended alternative, then waits.
- If the two stakeholders disagree, the manager does not pick a side on product questions: it records both positions and asks them to agree.
- Lasting decisions go into `docs/knowledge/decisions.md` (D-nnn: context, decision, alternatives, consequences, who decided, date). Task-only decisions stay in task.md.
- The stakeholders work on different machines (Windows + Android emulator; Mac + iOS). Claude's local memory is per machine, so anything the other stakeholder or a later session needs goes in the repository, never only in local memory.

## 7. Parallel work and file ownership

- One writer per file at a time. The plan in `design.md` assigns files to tasks, and task.md keeps the ownership table.
- Parallel by default: QA (writes `tests/`) and review (writes nothing in the code) after G3.
- Parallel developer tasks only when the plan marks them independent with disjoint files; each runs in its own git worktree (`isolation: worktree`) and the manager merges them in order, then G4 runs on the result.
- Read-only work (analysis, review) can run beside anything that does not change what it reads.
- Not in parallel: two writers on overlapping files; docs before review is clear; anything after a failed gate until the fix lands.

## 8. Git rules

The manager is the only one who changes git state. Agents only read it (status, diff, log, show).

1. **Start clean and safe.** At intake run `git status`. If there are uncommitted changes the task did not make, do not stash, reset, discard or commit them: ask the stakeholder how to proceed.
2. **One branch per task**, from an up-to-date `main` (`git fetch` first) unless a stakeholder names another base: `feature/<slug>`, `fix/<slug>`, `docs/<slug>`, `chore/<slug>`.
3. **Commit at gates**: when G3 passes with the developer's checks green (so QA and review work against a fixed commit), after each rework round, when G4–G6 pass (QA's tests), and at G8 (docs and the final record). Stage files by path (`git add <paths>`), never `git add -A` or `git add .`, so unrelated work and secrets stay out. Commit messages: short English imperative title, like the existing history.
4. **Never**: force-push, rewrite pushed history, push to or commit on `main`, `reset --hard`, `clean -f`, `checkout -- <path>`, `restore <path>`, `stash drop/clear`, `branch -D`, or `eas build/submit/update`. `.claude/hooks/git-guard.ts` blocks these for every Claude session in this repo. A stakeholder who decides one is needed runs it in their own terminal.
5. **Push and pull requests** are outward-facing: only when a stakeholder says so in the current session.
6. **Merging into main** is for people, after the iOS and Android checks (AGENTS.md rule 7).
7. **Concurrent sessions**: one task per branch. Before switching branches the tree must be clean; parallel tasks use worktrees.

## 9. Task records

Each task has a folder `docs/sdlc/tasks/<YYYY-MM-DD>-<slug>/`, committed with the work so both stakeholders (and later sessions) can read it.

| File | Written by | Content |
| --- | --- | --- |
| `task.md` | manager | objective, request, track, stage, status, assignments, gate table, decisions, risks, feedback, activity log, retrospective |
| `requirements.md` | requirements-analyst | FR, NFR, AC, impact, questions |
| `design.md` | mobile-architect | design, alternatives, decisions, task plan |
| `implementation.md` | software-developer | changed files, tests, deviations, checks |
| `test-report.md` | qa-engineer | AC matrix, tests added, bugs, device checklist |
| `checks.md` | run-gates script | latest automated check report |
| `review.md` | code-reviewer | findings, verdict, security review |
| `release.md` | docs-release-engineer | docs updated, release notes, PR text, readiness |

Every artifact uses the handoff frame from `.claude/skills/sdlc-handoff/SKILL.md` (status, inputs, assumptions, risks, proposed knowledge updates, handoff notes). An agent gets the paths of its inputs, never pasted copies, and the manager never asks for an artifact that already exists and is still valid.

The manager can always report status from the task folders (`/sdlc status`).

## 10. Continuous improvement

- At stage 9 the manager fills the task's retrospective: gate failures and their causes, rework loops, misunderstandings, unnecessary agent calls, time sinks.
- `/sdlc retro` reviews the retrospectives since the last entry in [improvements.md](improvements.md). It runs after every 5 tasks, or right away when the same gate fails for the same reason in two tasks.
- A recurring problem leads to a change in the place that prevents it: developer or QA instructions, a skill, a gate, a template or this policy. The change is made as a track D task, recorded in improvements.md (observation with evidence, change, files, how to tell if it worked), and checked again at the next retro.
- Process changes never weaken a gate or a stakeholder decision without the stakeholders' approval.
