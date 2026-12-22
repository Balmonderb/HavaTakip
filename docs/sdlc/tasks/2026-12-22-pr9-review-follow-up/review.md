# Review — 2026-12-22-pr9-review-follow-up
- Agent: code-reviewer · Stage: 7 Code review and security · Status: complete
- Inputs read: task.md, checks.md, `git diff 440350f..06edcee`, .claude/hooks/path-guard.ts, .claude/hooks/git-guard.ts, tests/sdlc-tooling.test.ts, tests/render-hook.ts, tests/use-route-duration.test.ts, docs/knowledge/testing.md, .claude/agents/qa-engineer.md, docs/sdlc/workflow.md, docs/sdlc/README.md, docs/knowledge/decisions.md, .claude/skills/sdlc/SKILL.md (intake), AGENTS.md, .github/pull_request_template.md
- Date: 2026-12-22

## Summary
The commit closes the other-drive hole in path-guard, makes git-guard skip the values of git's global options, documents the hook tests from #8 and adds the light lane (D-011). The path-guard fix holds against every bypass I tried, and the git-guard change causes no false blocks. One git global option (`--attr-source`) still hides a force-push. The light lane text has three gaps: a wording clash with the G4 rule, a scope that can weaken the gates, and it is not connected to AGENTS.md or the sdlc skill. All findings are MINOR or NIT, so it is safe to merge.

## Verdict
APPROVE (no BLOCKER or MAJOR). The MINOR findings are cheap and in scope, so I recommend fixing them before the PR is re-reviewed.

## Blockers
None

## Detailed Findings

**[MINOR] .claude/hooks/git-guard.ts:74 - `--attr-source <tree-ish>` still hides a force-push**
Problem: Git accepts `--attr-source` with its value as a separate token. I confirmed this locally: `git --attr-source HEAD rev-parse --abbrev-ref HEAD` printed `feature/ai-sdlc-workflow` (git 2.56.1). Because the option is not in `VALUE_OPTIONS`, `gitCall` reads `HEAD` as the subcommand. Probe result: `git --attr-source HEAD push --force` => allowed. The `=` form is blocked. This is the same kind of gap as review item 3, and the fix is one word. Other options I checked are fine: `--exec-path` and `--list-cmds` only take the `=` form, and `--super-prefix` is gone from this git ("unknown option").
Fix: add the option and a test case.
```suggestion
const VALUE_OPTIONS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env', '--attr-source']);
```
In tests/sdlc-tooling.test.ts, add `'git --attr-source HEAD push --force'` to the blocked list.

**[MINOR] docs/sdlc/workflow.md:33 - The sentence suggests G4 can be skipped in the light lane**
Problem: "Code review (G6) and the automated checks (G4) are never skipped for a code change, on any track, except in the light lane below" applies the exception to both gates. Light lane step 2 (line 49) says the checks still run. Readers get two different answers about G4, and the brief asked for exactly this to be unambiguous.
Fix:
```suggestion
The automated checks (G4) are never skipped. Code review (G6) is never skipped for a code change, on any track; only in the light lane below does the stakeholder's review of the pull request replace it.
```

**[MINOR] docs/sdlc/workflow.md:39,42 - Light lane scope can weaken the gates it relies on**
Problem: "tests only (new or changed tests in `tests/`)" covers deleting or loosening existing tests. That conflicts with testing.md §Regression ("Never delete or weaken an existing test"). It also covers `tests/render-hook.ts`, which decides whether hook tests run compiled, and `tests/sdlc-tooling.test.ts`, which pins down guard behavior. Weakening either one changes the guard or gate logic, which the lane says never qualifies. On the config side, "a lint rule severity" and "a script alias" cover downgrading a lint rule from error to warning, or editing the `lint` / `typecheck` / `test` scripts in package.json. `run-gates.ts` runs those scripts, so such a change weakens G4. None of these is "no behavior change" for the process.
Fix: tighten the two bullets, for example:
```suggestion
- tests only: new tests, or existing tests made stricter, in `tests/*.test.ts` (no app code; not `tests/render-hook.ts` or `tests/sdlc-tooling.test.ts`; never deleting or loosening a test);
...
- a one-line config change with no behavior change (an editor setting, a new script alias); not turning off or downgrading a lint rule, and not the `lint`, `typecheck` or `test` scripts the gates run.
```

**[MINOR] AGENTS.md:5 / .claude/skills/sdlc/SKILL.md:24-27 - The light lane is not connected to the rules that run the workflow**
Problem: AGENTS.md says a skipped stage is recorded "in the task record", but the light lane has no task record. SKILL.md Stage 1 always creates `task.md` (step 4) and a baseline (step 5), and its track choice (step 2) does not mention the lane. A manager following the skill will never use the light lane, or will use it with no instructions. The PR template's "Task record: … or none" line has no place for the "Light lane: <kind> — <why>" statement that workflow step 3 requires.
Fix: AGENTS.md: "…record the reason in the task record (in the light lane: in the pull request, workflow §2)." SKILL.md Stage 1 step 2: "If the change qualifies for the light lane (workflow §2), say which kind and why, skip steps 4–5, work on a branch, run `/quality-gates` without `--out` and give the stakeholder the PR line." PR template: `Task record: <!-- docs/sdlc/tasks/<task-id>/, "Light lane: <kind> — <why>", or "none" -->`. All of these are `.claude/`, AGENTS.md or `.github/` edits that belong to this task, so this task (not the light lane) is the right place for them.

**[NIT] docs/knowledge/testing.md:35 - `renderHook` is async**
Problem: `renderHook`, `rerender` and `unmount` return promises (tests/render-hook.ts:51-60), and every call in tests/use-route-duration.test.ts uses `await`. The doc's "`renderHook(hook, props)` returns …" leaves this out, and a test that forgets `await` asserts on an empty `renders`.
Fix: "`await renderHook(hook, props)` returns `renders`, `last()`, `rerender(props)` and `unmount()` (both async, `await` them)."

**[NIT] tests/sdlc-tooling.test.ts:66-86 - No allowed-case test for the new value options**
Problem: The new cases test only the blocked side. If the skip logic regressed, `git --git-dir .git status` would turn into a false block, and no test would catch it.
Fix: add `'git --git-dir .git status'`, `'git --git-dir=.git log --oneline'` and `'git -c core.pager=cat log'` to the allowed list. All three return null with the current code (probe below).

### Checks run (evidence)
- Quality gates on the committed code: `node --no-warnings .claude/skills/quality-gates/scripts/run-gates.ts` → commit `06edcee`, no uncommitted changes, lint PASS, typecheck PASS, `77 tests: 77 pass, 0 fail`, **Overall: PASS**.
- Probe script (scratchpad, imports both hook modules; path-guard called with `path.win32`, root `C:\Users\x\HavaTakip`, temp `C:\Users\x\AppData\Local\Temp`, allowed `tests/`, `docs/sdlc/tasks/`, `docs/knowledge/decisions.md`):
  - Blocked as expected: `D:\Other\notes.txt`; `d:\users\x\havatakip\tests\a.ts` (same path on another drive); UNC `\\server\share\x.txt`; `\\?\C:\…\src\lib\trip.ts` and `\\.\C:\…` (outside even when they point into the repo, which fails closed); `tests\..\src\lib\trip.ts`; `tests/../../outside.txt`; `..\HavaTakipx\x.ts` (sibling with a matching prefix); `…\Tempx\p` (temp sibling); `Temp\a\..\..\x`; `D:tests\a.ts`; the root itself (`C:\Users\x\HavaTakip`, `…\`, `.`, `''`); `TESTS\a.ts` and `DECISIONS.md` (wrong case is blocked, a safe false block).
  - Allowed as expected: lower-case drive and folders into `tests\`; the temp folder and files under it; `C:tests\a.ts` and `\Users\x\HavaTakip\tests\a.ts` (both resolve inside `tests\`).
  - Also allowed: `tests\.. \src\lib\trip.ts` and `tests\...\a.ts`. Win32 drops trailing dots and spaces, so these could in theory reach `src\`. I tested real writes with Node `fs.writeFileSync` on this Windows machine and every variant failed with `ENOENT`: Node treats `.. ` as a literal folder name, and nothing was written outside `tests\`. No escape through Node fs. Verify: this assumes Claude Code's Write/Edit tools write through Node fs; I cannot see that from the repo.
  - posix: `/repox/tests/a` and `/tmpx/a` blocked; `/repo/tests/../tests/x` and `/tmp/a` allowed.
  - git-guard: `git -c x=y push --force`, `git -C dir push -f`, `git --namespace foo push --force`, `git --config-env a=B push -f`, `git --no-pager push --force`, `git --bare push --force` blocked. `git --git-dir=.git status`, `git --git-dir .git status`, `git --work-tree=. status`, `git --git-dir .git log --oneline`, `git -c core.pager=cat log` allowed (no false block). `git --attr-source HEAD push --force` allowed (finding above). `git --git-dir push --force` is allowed, but real git reads `push` as the directory and fails on `--force`, so nothing is pushed.
- AC-1: checked the doc against tests/render-hook.ts. The `@/` resolver, React Compiler compile of `src/hooks/` with a throw when the compiler skips a file (render-hook.ts:20), the happy-dom `window`, `act` export, `renders`/`last`/`rerender`/`unmount`, and the dev dependencies (package.json:37,41,42,45; app.json:83 `reactCompiler`) all match. tests/use-route-duration.test.ts uses `t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now })`, `act(async () => t.mock.timers.tick(ms))` and `t.after`, as the doc says. qa-engineer step 3 matches. Only the NIT above is missing.
- AC-2, AC-3: met (tests at tests/sdlc-tooling.test.ts:43-46 and :102-115, probes above).
- AC-4: met, apart from the three MINOR wording and scope findings. D-011 matches workflow §2. The lane excludes `.claude/` and app logic explicitly, says "when in doubt, use track S", and keeps the §8 branch rules. The definition of done (workflow:99) still requires device checks, push and merge by people, and the lane does not change that.

## Security Review
- Write-area guard (path-guard): checked other drives, case differences, UNC and device-namespace prefixes, `..` segments, the root itself, sibling folders with matching prefixes for repo and temp, drive-relative paths, trailing dots and spaces, and alternate data streams (`tests\a.ts:stream` stays inside `tests\`). No path outside the agent's area passes. Every false block found fails closed. The other-drive hole from the review is closed.
- Git guard: no false block found; one missed block (`--attr-source`, MINOR). Escapes through nested shells, substitution and `eval` remain and are now listed in docs/sdlc/README.md:107. That matches task decision 2.
- Process: the light lane removes the agent review only for low-risk change kinds, and the stakeholder's PR review replaces it. As written, it could still cover weakening tests or lint rules (MINOR finding). No secrets, `.env` values, `EXPO_PUBLIC_*` keys, app code, dependencies or `app.json` are touched. The README now says that `main` has no branch protection, which is a repository fact, not a secret.

## Assumptions
- Claude Code's Write/Edit tools write through Node fs, so the trailing-dot and trailing-space path forms cannot escape on Windows (tested with Node `fs.writeFileSync` only).

## Risks and open questions
- **non-blocking**: `main` has no branch protection (README:107). The guards are the only barrier against a mistaken push to `main` from Claude. Turning protection on is a stakeholder decision.
- **non-blocking**: the SKILL.md and AGENTS.md wiring for the light lane (MINOR finding 4) needs the manager's edit, because `.claude/` and AGENTS.md are outside every agent's area.

## Knowledge updates proposed
- None beyond the fixes above. Possibly a note in docs/knowledge/testing.md that path-guard tests use `path.win32` so Windows rules run on macOS. The new test name already says this, so it is optional.

## Handoff notes
- Every finding is a manager edit (`.claude/hooks/git-guard.ts`, `docs/sdlc/workflow.md`, AGENTS.md, `.claude/skills/sdlc/SKILL.md`, `.github/pull_request_template.md`, `docs/knowledge/testing.md`, `tests/sdlc-tooling.test.ts`). After fixing them, send me the new commit for a re-review of the delta.

## Re-review (178546f)
- Scope: only the six findings above, in `git diff 06edcee..178546f` (git-guard.ts, SKILL.md, PR template, AGENTS.md, decisions.md, testing.md, workflow.md, sdlc-tooling.test.ts). The rest of the branch was not re-reviewed.
- Date: 2026-12-22

### Verdict
APPROVE (no BLOCKER or MAJOR). All four MINOR findings are fixed; one NIT is only partly fixed. Two new NITs came from the fixes themselves. None of them blocks the merge.

### Per finding
| # | Finding | Status | Evidence |
| --- | --- | --- | --- |
| 1 | [MINOR] `--attr-source <tree-ish>` hides a force-push | **Fixed** | git-guard.ts:74 now has `--attr-source` in `VALUE_OPTIONS`; tests/sdlc-tooling.test.ts:44 adds the blocked case. Probe (below): `git --attr-source HEAD push --force`, `… push -f origin feature/x`, `… reset --hard` and `git --attr-source HEAD -C . push --force` are now BLOCKED; `git --attr-source HEAD status` / `log --oneline` are still allowed (no false block). |
| 2 | [MINOR] workflow sentence suggests G4 can be skipped in the light lane | **Fixed** | workflow.md:33 now says G4 is never skipped and limits the light-lane exception to G6. Consistent with workflow.md:31 (track D "G4 still runs"), :48 (light lane step 2), :80 (G4 "nobody can override it") and D-011. |
| 3 | [MINOR] light lane scope can weaken the gates | **Fixed** | workflow.md:39 limits tests-only to new tests or stronger assertions; :42 excludes changes that affect the checks; :44 adds an explicit list (deleting, skipping or loosening a test; `tests/render-hook.ts`, `tests/sdlc-tooling.test.ts`; lint rule down or off; `lint`/`typecheck`/`test` scripts, `eslint.config.js`, `tsconfig.json`). D-011 (decisions.md:77) says the same. These are the files the gates actually depend on (package.json:53-55, `eslint.config.js` and `tsconfig.json` exist at the root). Matches testing.md §Regression. |
| 4 | [MINOR] light lane not wired into AGENTS.md, SKILL.md, PR template | **Fixed** (see new NITs A and B) | AGENTS.md:5 says the light lane's reason goes in the PR. SKILL.md:24 gives the light-lane path (branch, change, `/quality-gates` without `--out`, commit, PR line, skip steps 4–5 and later stages). `--out` is optional in run-gates.ts:4/:144, so this works. PR template:5 has the "Light lane: <kind> — <why it qualifies>" form. |
| 5 | [NIT] `renderHook` is async | **Partly fixed** | testing.md:35 now says `await renderHook(...)` (it is async). It still does not say that `rerender` and `unmount` return promises too (tests/render-hook.ts:57,59). Low impact: both wrap `act`, and the example test awaits them. Optional: add "(`rerender` and `unmount` are async too)". |
| 6 | [NIT] no allowed-case tests for value options | **Fixed** | tests/sdlc-tooling.test.ts:66-68 adds `git --git-dir .git status`, `git --git-dir=.git log --oneline` and `git -c core.pager=cat log` to the allowed list; all three return null in the probe. |

### New findings introduced by the fixes

**[NIT] .claude/skills/sdlc/SKILL.md:24 - Light lane steps come before the step 3 git checks**
Problem: Step 2 tells the manager to "create the branch, make the change, … commit" and to skip steps 4–5. Step 3 (`git status`, stop on changes this task did not make, `git fetch origin`, branch from `origin/main`) is not skipped, but a manager reading in order has already branched and changed files by the time it reaches step 3. The dirty-tree check then cannot tell the task's changes from older ones. workflow.md:47 ("branch rules of section 8 still apply") limits the damage, and git-guard still blocks commits on `main`.
Fix: point the lane at step 3 explicitly.
```suggestion
If the change qualifies for the light lane (workflow §2, read the exclusions), say so, do step 3, then make the change, run `/quality-gates` without `--out`, commit, and give the stakeholder the PR line "Light lane: <kind> — <why>" with the checks summary; skip steps 4–6 and the later stages.
```
(Whether step 6 still applies is up to the manager; a light-lane change should never conflict with a decision, so skipping it is safe.)

**[NIT] .github/pull_request_template.md:5 - The "none" option was dropped**
Problem: The old template allowed `"none"`, and my suggested fix kept it. The new text offers only a task record or a light-lane line. A stakeholder opening a PR by hand outside a Claude session (the template applies to every PR in the repo) now has no valid choice. Leaving the line blank would be ambiguous.
Fix: `Task record: <!-- docs/sdlc/tasks/<task-id>/ (SDLC workflow), "Light lane: <kind> — <why it qualifies>" (docs/sdlc/workflow.md §2), or "none" -->`

No contradictions found between the new light-lane text and the rest of workflow.md (§2 table, §4 G4/G8 rows, §8), SKILL.md, AGENTS.md, D-011 or docs/sdlc/README.md:58. README:58 summarizes the lane without the check-weakening exclusions, but it links to workflow §2, so that is acceptable.

### Checks run (evidence)
- `git rev-parse --short HEAD` → `178546f`; working tree clean.
- git-guard probe (scratchpad script importing `checkCommand` from .claude/hooks/git-guard.ts, branch `feature/ai-sdlc-workflow`): BLOCKED `git --attr-source HEAD push --force`, `git --attr-source=HEAD push --force`, `git --attr-source HEAD push -f origin feature/x`, `git --attr-source HEAD reset --hard`, `git --attr-source HEAD -C . push --force`, `git --git-dir .git push --force`, `git --work-tree . reset --hard`. Allowed: `git --attr-source HEAD status`, `git --attr-source HEAD log --oneline`, `git --git-dir .git status`, `git --git-dir=.git log --oneline`, `git -c core.pager=cat log`.
- Real git still accepts the separate-token form: `git --attr-source HEAD rev-parse --abbrev-ref HEAD` → `feature/ai-sdlc-workflow`.
- `node --no-warnings --test tests/sdlc-tooling.test.ts` → `ℹ pass 10` / `ℹ fail 0`.
- `npm test` → `ℹ tests 77` / `ℹ pass 77` / `ℹ fail 0`. Lint and typecheck were not re-run by me; checks.md records lint PASS and typecheck PASS (2026-12-22T09:20:14Z, 06edcee plus these 8 files uncommitted, which is the content of 178546f).

### Security (delta)
git-guard: the one missed block is closed and no new false blocks were found. The light lane can no longer be used to weaken tests, lint, typecheck or the test runner. No app code, secrets, `EXPO_PUBLIC_*` values, dependencies or `app.json` touched.

### Handoff notes (re-review)
- G6 can be marked PASS at 178546f. The two new NITs and the rest of NIT 5 are optional one-line manager edits (`.claude/skills/sdlc/SKILL.md`, `.github/pull_request_template.md`, `docs/knowledge/testing.md`). They need no further re-review.
