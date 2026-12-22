# Process improvements

Changes to the development workflow, its agents, skills and gates, with the evidence that led to each. Added by the manager after a retrospective (`/sdlc retro`, [workflow §10](workflow.md#10-continuous-improvement)). Review each entry's "Check" at the next retro.

Format: **IMP-nnn Title** · date · trigger · change · files · check.

---

### IMP-001 Initial SDLC environment
2026-12-21 · Baran's request to make an SDLC workflow the standard process

- **Change**: manager playbook (`sdlc` skill); six agents, three of them improved from the existing ones (architect now also plans; reviewer adds security and compliance; developer gets plan, scope and handoff rules) and three new (requirements-analyst, qa-engineer, docs-release-engineer). The project block copied into three agents moved to the shared `sdlc-handoff` skill. Task folders, quality gates G1–G8, git-guard and path-guard hooks, and evidence from `run-gates.ts`.
- **Files**: `.claude/`, `docs/sdlc/`, `docs/knowledge/`, AGENTS.md, `tests/sdlc-tooling.test.ts`.
- **Check**: at the first retro, look at whether tasks reach ready-for-review without the manager redoing an agent's work, and how many agent calls a track M task takes. Compare with the simulation baseline (IMP-002).

### IMP-002 Validation run: baseline and fixes to the setup
2026-12-21 · end-to-end simulation, task `2026-12-21-first-trouble-time` (branch `feature/first-trouble-time`), run in fresh headless sessions

- **Baseline**: track M, 16 ACs. One session took it from requirements to ready-for-review: 7 agent calls (analyst, architect, developer, QA and reviewer in parallel, docs, plus one docs follow-up), no rework loops, about 20 minutes, about $11. Tests went from 60 to 83. Commits: code and tests, docs, final record. Nothing pushed.
- **Verified**: a fresh session sees all 6 agents and 3 skills. path-guard blocked a probe write to `src/` from requirements-analyst and allowed `docs/sdlc/tasks/`. git-guard blocked `git branch -D` in Bash and PowerShell, and let commit messages that mention blocked commands through. run-gates reported FAIL (exit 1) for a deliberately failing test.
- **Defects found and fixed**:
  - run-gates trimmed the leading space of `git status --porcelain`, so the first file lost its first character. Fixed and covered by a test.
  - The commit point was "after G4" in workflow §8 but "after G4–G6" in the skill. Now the manager commits when G3 passes, so QA, review and re-review all work against a fixed commit.
  - Agents added during a session may not register until a new session starts. Documented in README limitations.
- **From the manager's retro (one occurrence each, concrete misses), fixed in the skill**:
  - The stage-8 list of accepted knowledge updates missed QA's proposal. It is now built from every artifact.
  - Checking that QA covered the reviewer's test gaps was done ad hoc. It is now an explicit cross-check at G5/G6.
- **Watch (one occurrence, no change yet)**:
  - The analyst cited a line number one off. If it recurs, require quoting the cited text.
  - The docs agent fixed an older README inaccuracy outside the task, and the manager accepted it after checking it against the code. If it recurs, write that rule into the docs agent.
- **Check**: at the next retro, confirm re-reviews cite a commit range, and that no proposed knowledge update is dropped.

### IMP-003 Size stakeholder feedback before routing it
2026-12-21 · feedback round 1 of the validation task

- **Observation**: a one-string copy change ("first:" → "first at", en only) went through the analyst, developer, QA, reviewer and docs: 5 agent calls and about $8. The skill said "a requirement change goes to stage 2", and the manager followed it literally. Track S would have needed 2 calls.
- **Change**: the feedback procedure (sdlc skill, workflow §6) sizes each item first. Small items take the track S path inside the task: the manager updates the ACs, then developer, checks and a review of the delta. QA and docs are called only when their files change.
- **Files**: `.claude/skills/sdlc/SKILL.md`, `docs/sdlc/workflow.md`.
- **Check**: the next small feedback round, Q8 of the validation task, should take 2–3 agent calls.
- **Result** (2026-12-21, feedback round 2): met. Q8 = E (a two-string change in hi and zh) took 3 agent calls: developer, reviewer re-review of the delta, docs. Round 1 took 5. The cost fell less than the call count (about $7 against $8), because the re-review was thorough (mutation checks). The manager did the QA step itself and made one wrong claim about a test; the reviewer caught it before the commit, so the review gate stays mandatory on the small path.
- **Also verified**: a fresh session took a `waiting-stakeholder` task to ready-for-review from the task record alone, and `/sdlc status` in another fresh session rebuilt the full gate table from the records (about $0.50). A feedback prompt that arrived truncated was neither guessed at nor built: the manager asked for the full text.
