# Development workflow with Claude Code

Every change to HavaTakip goes through one software development life cycle. A manager (the main Claude Code session) runs it, and six specialist agents do the work. This page is for the stakeholders, Baran and balmonderb: how it works, how to start work, how to give feedback, and what stays manual. The rules themselves are in [workflow.md](workflow.md).

## How it fits together

```mermaid
flowchart LR
  S(["Stakeholders<br/>Baran · balmonderb"]) -->|"/sdlc request · feedback · approvals"| M["Manager<br/>main session + sdlc skill"]
  M -->|"2"| RA[requirements-analyst]
  M -->|"3–4"| AR[mobile-architect]
  M -->|"5"| DEV[software-developer]
  M -->|"6"| QA[qa-engineer]
  M -->|"7"| CR[code-reviewer]
  M -->|"8–9"| DR[docs-release-engineer]
  RA & AR & DEV & QA & CR & DR <-->|"read inputs, write own artifact"| T[("docs/sdlc/tasks/&lt;id&gt;/<br/>task record + handoffs")]
  M <-->|"gates, status, decisions"| T
  RA & AR & DEV & QA & CR & DR -.->|read| K[("docs/knowledge/<br/>AGENTS.md")]
  M -->|"commits on task branch"| G[(git)]
  M -->|"ready-for-review + manual checklist"| S
```

- **The manager** is the Claude Code session you talk to. It follows the `sdlc` skill: it creates the task record and branch, sends each stage to its agent, checks every result against a quality gate, commits, and reports to you. It is the only one that touches git and the only one that talks to you.
- **The agents** each own one stage and start with no memory of your conversation. Everything passes through the task folder: an agent reads the earlier artifacts and writes its own in a shared format (`sdlc-handoff` skill). A hook keeps each agent writing only in its own area.
- **Project knowledge** lives in the repository, so it reaches both of your machines and every later session: [architecture](../knowledge/architecture.md), [testing](../knowledge/testing.md), [decisions](../knowledge/decisions.md), [known issues](../knowledge/known-issues.md), plus AGENTS.md.

## Agents

| Agent | Stage | Does | Can write |
| --- | --- | --- | --- |
| requirements-analyst | 2 | turns a request into requirements, acceptance criteria, impact and questions | its artifact |
| mobile-architect | 3–4 | design, alternatives, security and platform impact, decisions, task plan with file ownership | its artifact |
| software-developer | 5 | implements the plan with unit tests, reports deviations | app code, tests, config, its artifact |
| qa-engineer | 6 | verifies each acceptance criterion, adds edge-case and regression tests, runs all checks, writes the device checklist | `tests/`, its artifacts |
| code-reviewer | 7 | correctness, security, platform, performance and compliance review with severities | its artifact |
| docs-release-engineer | 8–9 | README and knowledge updates, decisions, release notes, PR text, readiness check | `docs/`, README, AGENTS.md, `.github/` |

Agent definitions: `.claude/agents/`. You can also call one directly outside the workflow (for example "use the code-reviewer agent on my diff"); then it works in standalone mode and writes no task files.

## Skills

| Skill | Who uses it | What it does |
| --- | --- | --- |
| `/sdlc` | you and the manager | runs the workflow: new request, `status`, `resume`, `feedback`, `retro` |
| `/quality-gates` | you, the manager, developer, QA, release | runs lint, typecheck and tests (optionally expo-doctor) and writes an evidence report with real exit codes |
| `sdlc-handoff` | every agent (preloaded) | shared project context, evidence rules and the handoff format |

## Starting work

In Claude Code, in this repository:

```text
/sdlc Add the total trip distance to the widget
```

Writing the request in plain words ("fix the arrival note when the trip crosses midnight") works too: AGENTS.md makes the session use the workflow for any change. Questions and explanations don't start a task.

The manager answers with the task id (for example `2026-12-21-widget-distance`), the track it chose and why, and the branch. Small changes take a short path (track S). Tests-only, comment-only, typo and one-line config changes with no behavior change can skip the task record in the light lane (workflow §2): the checks still run, the pull request says why it qualifies, and your review of the pull request replaces the agent review. Risky ones (new dependency, native code, permissions, privacy) take track L and need your approval of the requirements and the design.

## While it runs

- **Status**: `/sdlc status` (all open tasks) or `/sdlc status <task-id>`, which shows the stage, the gates passed, what's next and what is waiting on you. The task record `docs/sdlc/tasks/<id>/task.md` has the same information in more detail.
- **Questions to you**: the manager collects the blocking questions and asks them together, each with options and a recommendation. Routine technical choices are not brought to you (see [what the manager decides](workflow.md#5-rework-and-escalation)).
- **Feedback**: `/sdlc feedback <task-id> <your feedback>`, or just say it in the session. The manager logs it verbatim, evaluates it (feasibility, fit with decisions, security, maintainability, cost) and sends it back to the right stage. If it conflicts with a decision or standard, you get the issue, the pros and cons, and a recommendation before anything is built.
- **From the other machine**: pull the task branch, open Claude Code and run `/sdlc resume <task-id>` or `/sdlc feedback <task-id> …`. The task folder carries everything; nothing depends on the first machine's chat. Comments on the GitHub pull request reach the workflow when one of you pastes them into a session.
- If you two disagree, the manager records both positions and asks you to agree; it does not pick.

## Quality gates in short

Eight gates (G1–G8, [details](workflow.md#4-quality-gates)): requirements ready → design ready → implementation complete → automated checks pass → acceptance verified → review clear → docs updated → ready for review. Each needs evidence in the task record. The automated checks come from a script, never from an agent's word. A BLOCKER or MAJOR review finding, a failing test or a type or lint error stops the task until it is fixed or you explicitly accept it.

## What stays with you

When the manager reports **ready-for-review**, you get the PR text and a device checklist (`release.md`, `test-report.md`). Then:

1. Check the change on **Android** (emulator on Windows) and on **iOS** (Mac/iPhone) with the checklist.
2. Tell the manager to push and open the pull request, or do it yourself.
3. Merge into `main` after both platforms are checked (AGENTS.md rule 7).
4. Builds and releases (`eas build`, `eas update`, store submission) are yours. The git-guard hook blocks Claude from running them, and from force-pushing, committing to `main` or discarding work.

## Improving the process

At the end of each task the manager writes a short retrospective in the task record. Every 5 tasks, or when the same gate fails twice for the same reason, `/sdlc retro` looks for patterns and changes the agent, skill or gate that would have prevented them. Each change is logged in [improvements.md](improvements.md). Changes that would weaken a gate need your approval.

## Files

| Path | What |
| --- | --- |
| `AGENTS.md` | rules every session follows, including "use the workflow" |
| `docs/sdlc/workflow.md` | the policy: roles, tracks, stages, gates, severity, escalation, git rules |
| `docs/sdlc/tasks/<id>/` | one folder per task (task record and handoffs), committed with the work |
| `docs/sdlc/improvements.md` | process change log |
| `docs/knowledge/` | architecture, testing, decisions, known issues |
| `.claude/skills/sdlc/` | the manager's playbook and the task template |
| `.claude/skills/sdlc-handoff/` | shared agent rules; `scripts/docx-text.ts` reads the PRD/UX .docx files |
| `.claude/skills/quality-gates/` | `scripts/run-gates.ts`, the check runner |
| `.claude/agents/` | the six agents |
| `.claude/hooks/` | `git-guard.ts` (project hook in `.claude/settings.json`), `path-guard.ts` (per-agent hook) |
| `tests/sdlc-tooling.test.ts` | tests for the hooks and scripts (part of `npm test`) |

## Limitations

- **Requirements**: Node.js 22.18+ on the PATH (hooks and scripts are TypeScript run by Node), and Claude Code 2.1.277+ (reading AGENTS.md); built and tested on 2.1.353. Accept the folder-trust prompt, or the agents' write limits do not run.
- **New or changed agents** load when a session starts. After pulling changes to `.claude/agents/`, start a new session (or open `/agents`) if an agent is reported as not found. Skills and AGENTS.md are picked up without a restart.
- **Headless runs** (`claude -p`) from Windows PowerShell 5.1 cut a prompt at its first double quote. Pipe the prompt in instead: `$prompt | claude -p …`.
- **No device testing by agents.** UI, maps, share sheet, widget and screen readers are checked by you; agents write the checklist and never mark it passed.
- **The write limits are not a sandbox.** path-guard checks the Write and Edit tools; an agent could still write through a shell command. The role instructions are the main control and the hook is a backstop. git-guard reads the command text: it handles chains (`&&`, `;`, `|`), quoting and git's global options (`-C`, `-c`, `--git-dir`, `--work-tree`), but not a git command hidden inside another shell (`bash -c '…'`, `sh -c`, `pwsh -Command`), command substitution (`` `…` ``, `$(…)`), `eval`, aliases or scripts. These are not used in normal work. `main` has no branch protection on GitHub (checked 2026-12-22); turning it on (require a pull request) would make pushes to `main` impossible from any tool, not only from Claude.
- **Cost and time**: the validation task (track M, 16 acceptance criteria) took 7 agent calls, about 20 minutes and about $11 of API usage; a small feedback round about $8 before IMP-003. All agents use the session's model; to save cost, give an agent a cheaper model with `model: sonnet` in its frontmatter.
- **The manager's context** grows over a long task. If a session runs out, a new session continues with `/sdlc resume <task-id>` from the task record.
- **GitHub**: the `gh` CLI is not installed on the Windows machine, so the manager reads public PR reviews through the GitHub REST API with `curl` and cannot comment or open PRs itself; open PRs on github.com (or install `gh`).
- **Product docs** (PRD, UX spec) are older than some decisions; see KI-1 and KI-2 in known-issues.
