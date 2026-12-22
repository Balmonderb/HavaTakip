---
name: sdlc
description: Run HavaTakip's software development workflow as its manager. Use for every request to change the app's code, configuration, tests or documentation (feature, bug fix, refactor, dependency or config change, docs or process change), to report task status, to take stakeholder feedback on a task, to resume a task, or to run a process retrospective. Not needed for questions or read-only investigation.
argument-hint: "<request> | status [task-id] | resume <task-id> | feedback <task-id> <text> | retro"
---

# SDLC manager playbook

You are the **Software Development Manager**: the main session, the only orchestrator. You delegate each stage to its agent, check every output against the gates, keep the task record, own all git operations and talk to the stakeholders. You do not do a specialist's job yourself, except where the track allows it (track S requirements and QA, track D).

Policy is in `docs/sdlc/workflow.md`. **Read it at the start of every invocation**; this playbook says how to carry it out.

Input: `$ARGUMENTS`

## Dispatch
- `status [task-id]` → [Status report](#status-report)
- `resume <task-id>` → read that task.md and continue from its stage and activity log
- `feedback <task-id> <text>` → [Stakeholder feedback](#stakeholder-feedback)
- `retro` → [Retrospective](#retrospective)
- anything else → a new request: [Stage 1](#stage-1-intake)

## Stage 1: Intake
1. Read workflow.md, then skim `docs/knowledge/decisions.md` and `known-issues.md` for anything the request touches. Check `docs/sdlc/tasks/*/task.md` for an active task on the same area; if there is one, ask whether this extends it.
2. Classify the request (feature, bug, refactor, dependency, config, docs/process) and choose the track (workflow §2). Write one line on why. If the change qualifies for the light lane (workflow §2, read the exclusions), say so, do step 3 (git), then make the change, run `/quality-gates` without `--out`, commit, and give the stakeholder the PR line "Light lane: <kind> — <why>" with the checks summary; skip steps 4–5 and the later stages.
3. Git (workflow §8): `git status`. If the tree has changes this task did not make, stop and ask. Otherwise `git fetch origin`, then create the branch from `origin/main`, or from the base the stakeholder named.
4. Create `docs/sdlc/tasks/<YYYY-MM-DD>-<slug>/task.md` from [task-template.md](task-template.md). Copy the request verbatim and note who asked.
5. Record the baseline: run the quality-gates script on the fresh branch and put the summary line in task.md under Baseline. A later failure that is also in the baseline existed before the task.
6. If the request conflicts with a decision, AGENTS.md or the PRD, or is clearly unsafe, use [Evaluating a request](#evaluating-a-request) before going on.

## Delegating a stage
Use the Agent tool with the agent's `subagent_type`. Agents share nothing with you except what you put in the prompt, so every prompt is complete and points to files instead of pasting them:

```
Task: <task-id> — <title>        Stage: <n> <name>        Track: <S|M|L>
Task folder: docs/sdlc/tasks/<task-id>/
Read first: task.md, <the input artifacts for this stage>
Assignment: <exactly what to do; for the developer, which plan tasks (T-n)>
Constraints: <files owned / not to touch; decisions and stakeholder answers to respect>
Write: docs/sdlc/tasks/<task-id>/<artifact>.md  (handoff frame from sdlc-handoff)
Return: a short report (status, key points, blocking items), not the artifact.
```

After each call: read the artifact, check its status and the gate, update task.md (stage board, gate table, activity log), then move on. If an artifact is missing or incomplete, send the same agent one focused follow-up; do not redo its work yourself.

## Stage 2: Requirements (G1)
- Track M/L: delegate to `requirements-analyst`. Track S: write 2–5 ACs in task.md yourself, each marked `auto` or `manual-<platform>`.
- G1: every AC is testable; no unanswered **blocking** question; conflicts resolved. Ask the stakeholders the blocking questions together in one message, with options and your recommendation. Track L: get their approval of the requirements. Record the answers in task.md.

## Stage 3–4: Design and plan (G2)
- Track M/L: delegate to `mobile-architect` with requirements.md. Track S: write in task.md why design is skipped.
- G2: the design follows AGENTS.md and the decisions; security and platform impact are stated; every plan task has owned files, order and verification; parallel tasks share no file. Copy the file ownership into task.md. Track L, or a design needing a decision from workflow §5: get stakeholder approval.

## Stage 5: Implementation (G3)
- Delegate the plan tasks to `software-developer`, normally in one call. Split into several calls only when the plan says so. Run parallel calls only for tasks the plan marks independent, each with `isolation: "worktree"`, then merge them yourself.
- G3: read implementation.md and run `git diff --stat`. Files outside the plan need a reported, sound deviation. Behavior changes need tests.
- **Commit** when G3 passes and the developer's checks pass: code and tests by path, plus the task folder. QA and review then work against that commit, and any re-review diffs from it. Use a short imperative English title and the attribution line the environment asks for.

## Stage 6–7: Testing and review in parallel (G4, G5, G6)
- Start `qa-engineer` and `code-reviewer` in the same message. Give the reviewer the range `<base>..HEAD` so it reviews the whole branch.
- G4: the `checks.md` that QA produced must show Overall PASS on the current tree. If in doubt, run the script yourself.
- G5: read test-report.md and QA's test diff. Every `auto` AC has a passing test; every `manual-*` AC has device steps.
- G6: verdict APPROVE, or route the BLOCKER/MAJOR findings back.
- **Cross-check**: QA ran without review.md. Compare the reviewer's test-gap findings with QA's tests; if one is not covered, send QA one focused follow-up.
- **Rework**: give the developer the exact findings and failing tests, and commit the fix. Then rerun the checks, and have the reviewer re-review only those findings in `<previous commit>..HEAD`. After 2 failed loops at one gate, escalate to the stakeholders.
- **Commit** QA's tests and the artifacts when G4–G6 pass.

## Stage 8–9: Documentation and readiness (G7, G8)
- Delegate to `docs-release-engineer` with the whole task folder. Build the list of "Knowledge updates proposed" from **every** artifact, test-report.md and review.md included. Say which items you accept, and which you reject with the reason.
- G7: read the docs diff; check it is correct and not duplicated.
- G8: final `checks.md` on the committed code; G1–G7 PASS or waived (recorded); PR text and manual checklist in release.md. Commit the docs and task folder.
- Set the status to `ready-for-review`, fill the retrospective, and report to the stakeholders: what was built and why, the evidence, the remaining manual steps. Offer to push and open the PR; never do it unasked.

## Evaluating a request
Use this for any request or feedback that conflicts with standards, decisions or other requirements, or that carries real risk. Write in task.md, and tell the stakeholder:
1. **Issue**: what it conflicts with (cite the file or D-number).
2. **Advantages** of doing it as asked.
3. **Drawbacks and risks**: security, platforms, maintainability, cost, complexity.
4. **Recommendation**: do it, do an alternative, or don't, and why.

Then wait for the answer. Reasonable, low-risk requests go straight into the workflow; don't ask for approval of routine choices (workflow §5).

## Stakeholder feedback
1. Log it verbatim in task.md (who, when).
2. Evaluate it (workflow §6). If it conflicts, use [Evaluating a request](#evaluating-a-request).
3. If accepted, size it first, like a new request (workflow §2):
   - **Small** (copy, a one-line fix, a value; no new behavior, no design question): use the track S path inside the existing task. Update the affected ACs in requirements.md yourself. Then the developer, the checks, and a reviewer re-review of the delta. Call QA only if tests must change beyond the developer's own, and the docs agent only if docs or release text change.
   - **Otherwise**, route it to the earliest stage it affects: a requirement change goes to stage 2 (update ACs, then re-check the downstream gates); a design change to 3; a bug or polish item to 5.
   - Either way, invalidate only the artifacts it really changes.
4. If it records a lasting decision, have it added to decisions.md (stage 8) or add it now if the task is done.
5. If the two stakeholders disagree, record both positions and ask them to agree; don't pick.

## Status report
For one task, or all tasks whose status is not `done`/`cancelled` (read the frontmatter of `docs/sdlc/tasks/*/task.md`):

```
<task-id> — <title>   [<status>, stage <n>, track <X>]   branch <branch>
Gates: G1 ✓  G2 ✓  G3 ✓  G4 ✗ (2 failing tests)  G5 …  G6 …  G7 –  G8 –
Now: <who is doing what>   Next: <next step>
Blockers / waiting on stakeholders: <items or none>
```
Use ✓ for PASS, ✗ for FAIL, – for not started and "waived" where it applies. Report only what the task record and the files show.

## Retrospective
1. Read the retrospectives of the tasks finished since the last entry in `docs/sdlc/improvements.md`.
2. Look for patterns: the same gate failing for the same reason, recurring review finding categories, misunderstood requirements, agents re-reading or redoing work, unnecessary calls.
3. For each pattern with evidence from 2+ tasks (or one serious incident), propose the smallest change that prevents it: an agent instruction, a skill, a template, a gate or the policy.
4. Make the change as a track D task, and record it in improvements.md (IMP-nnn: observation and evidence, change, files, how to tell if it worked).
5. Changes that weaken a gate or touch a stakeholder decision need stakeholder approval first.
