# Review — 2026-12-23-privacy-policy
- Agent: code-reviewer · Stage: 7 Review (T-4 only) · Status: complete for T-4
- Inputs read: task.md (header), design.md (section 4, PR #12/#14, Platform Impact, plan), requirements.md (FR-13 to FR-16, AC-7 to AC-10, AC-27, AC-30), implementation.md, commit `b2a7549`, the changed files in full, `src/app/index.tsx`, `src/lib/{history,widget-data}.ts`, installed source of expo-widgets 58.0.33 and async-storage 2.2.0
- Date: 2026-12-29

# T-4: clear history, logic only (`b2a7549`)

## Summary
The recent trips and the "widget may hold a trip" note become two shared stores, each with a clear function, and the forecast screen writes the widget through the second one. On iOS and Android I found no way in this code for a cleared trip to come back; the device check for a redelivered Android link is still open. Safe to continue with T-5. One gap remains on web with two tabs, and one guard has no test.

## Verdict
APPROVE (no BLOCKER or MAJOR; 2 MINOR)

## Blockers
None

## Detailed Findings

**[MINOR] src/hooks/use-recent-trips.ts:47 - On web, a second tab writes cleared trips back**
Problem: the shared list is shared within one JavaScript runtime. Two browser tabs each have their own list but the same storage. Clear in tab 1, then plan a trip in tab 2: `remember` adds to tab 2's old list and saves it. Reproduced in a scratch copy with two module copies on one fake storage: after the clear, storage held `C, A, B`. The old per-screen hook had the same gap, and web is not a release target, but FR-13 and the policy text promise deletion. iOS and Android have one runtime, so they are not affected.
Fix: either record it in `docs/knowledge/known-issues.md` as an accepted web limitation, or let other tabs follow the storage. The browser sends `storage` only to the *other* tabs. A small web-only listener would do; keep it behind a capability check, because React Native has a `window` without DOM events. Verify in a browser that the event key equals `recent-trips`.

**[MINOR] src/hooks/use-recent-trips.ts:62 - The `mine === changes` guard has no test**
Problem: replacing the condition with `true` leaves all 23 T-4 tests green. The guard matters: without it, a failed clear followed by a new trip puts the old list back on screen while storage holds only the new trip, and the next `remember` saves the old trips again. The current code is right (scratch run: list and storage both `C`).
Fix: add this test to `tests/use-recent-trips.test.ts`.

```suggestion
test('silme basarisiz olurken eklenen arama eski listeyle ezilmez', async (t) => {
  quiet(t);
  reset({ 'recent-trips': JSON.stringify([A, B]) });
  const screen = await (await freshHook())();
  fail('removeItem');
  await act(async () => {
    const clearing = screen.last().clear();
    screen.last().remember(C);
    assert.equal(await clearing, false);
  });
  assert.deepEqual(names(screen.last().recent), ['C']);
  assert.deepEqual(saved(), ['C']);
});
```

## What was checked

**Races**
- Clear against remember: calls reach storage in call order. On iOS async-storage uses one serial queue, on Android a `SerialExecutor`.
- Clear against first load: the change counter drops the late result.
- Two clears that both fail: the list comes back from storage (scratch run: `A, B`, both `false`).
- Clear against widget write: the count is compared before the note is saved and again right before the write. No `await` lies between the second comparison and the native call, and a later clear is queued behind it.
- Native side: both platforms store the widget data synchronously inside the call (Android with `commit = true`) and redraw afterwards. Android redraws run one at a time behind a mutex. By reading, emptying and filling in quick succession ends with the newest data.

**Can a cleared trip come back?** An open forecast keeps its old count, so a language change cannot rewrite it. A retry or a new plan takes a new count, and `submit` uses `router.push`, so planning the same trip again fills the widget. Not decided by this code: Android may deliver an old link again after the app is removed from memory. The design already lists this as a device check.

**First start after an update:** without a note, the widget is emptied once, before any fill. Until T-5 this happens at the first forecast, not on the Plan screen. The recent trips key and format are unchanged.

**React:** both snapshots are stable between changes, and lists are replaced, not mutated. `widgetClears()` is read in an effect, not during render. The widget effect lists all its dependencies. Both hooks compile with React Compiler in the tests.

**Platforms:** Expo Go never loads the widget module; web has its own file. Both save `'1'` and then `'0'` for each forecast, which is harmless.

**Tests:** I repeated four of the changes from implementation.md or close variants (first check, second check, late-load guard, `remember` without the counter) and added two. Five of the six made tests fail; the sixth is the second finding. The tests cannot show that `result.tsx` passes the right count; I checked that by reading. `update.ts` is tested with fake native modules only.

**Deviations**

| Deviation | Result |
| --- | --- |
| 1. A failed write keeps `'1'` if the widget may already hold a trip | Sound, and safer than the design: `'0'` would hide the button while an old trip is visible |
| 2. A failed delete with an empty list reads storage again | Sound; it also covers two failed clears |
| 3. A failed first read is tried again by the next screen | Sound; same as before |
| 4. T-4 before T-3 | Sound; T-4 adds no user-visible text. I did not check the approval record |

**Compliance:** AC-7 and AC-30 are covered by automatic tests. FR-15 and FR-16 are met in the logic. FR-13 and FR-14 need T-5. Only the files planned for T-4 and implementation.md changed. Nothing unrequested was added.

**Checks run in this session on `b2a7549`:** `npm run lint` no problems; `npm run typecheck` no errors; `npm test` `ℹ pass 134`, `ℹ fail 0`. No simulator, device, browser or build was used.

## Security Review
- Stored data: the new key `widget-trip` holds only `'0'` or `'1'`. `recent-trips` is still validated by `parseRecent`.
- Logs: the new warnings contain the error object, no trip data added by the app.
- No new network call, dependency, permission, key, link or `app.json` change.
- Deletion: failures are returned as `false`, so T-5 can show them. The web gap is the first finding.

## Assumptions
None.

## Risks and open questions
- **non-blocking:** accept the two-tab gap on web, or fix it?
- **non-blocking:** the three extra device checks in design.md "Platform Impact" are MANUAL and not run.

## Knowledge updates proposed
- `docs/knowledge/known-issues.md`: the two-tab gap on web, if it is accepted.

## Handoff notes
- T-5 must run both clear functions even if the first fails, and show the error if either returns `false`.
- If a new trip is planned while a failing clear is still running, `clear` returns `false` although the old trips are already overwritten. The error is then overcautious, not wrong in a harmful way.
