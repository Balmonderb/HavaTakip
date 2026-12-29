# Release — 2026-12-29-ios-text-size
- Agent: docs-release-engineer · Stage: 8–9 Documentation and release readiness · Status: complete
- Inputs read: task.md, implementation.md, review.md (with the re-review), checks.md, diff `53aadf7..01e1932`, docs/knowledge/
- Date: 2026-12-29

## Documentation updated
| File | What changed |
| --- | --- |
| `docs/knowledge/decisions.md` | D-012 revised: the text key applies on iOS too, with the reason for the `Marker` key and what to recheck after React Native upgrades. |
| `docs/knowledge/known-issues.md` | KI-15 removed (fixed here). KI-16 removed after the VoiceOver check on a real iPhone. KI-13 extended with the iPhone header problem at the accessibility text sizes. |
| `docs/knowledge/architecture.md` | The `TextSizeProvider` description names iOS and Android. |

README and testing.md: no change; neither describes this behavior.

## Release notes
**Türkçe**
- iPhone'da uygulama açıkken yazı boyutunu değiştirdiğinizde yazılar artık hemen yeni boyuta geçiyor; uygulamayı yeniden başlatmanız gerekmiyor.
- Harita etiketleri ve açık pencereler de yeni boyuta uyuyor; geri bildirim penceresine yazdığınız mesaj silinmiyor.

**English**
- On iPhone, text now takes the new size right away when you change the text size while the app is open; no restart is needed.
- Map labels and open windows follow the new size too, and a message typed in the feedback window is kept.

## Pull request description
Title: **Follow the text size setting on iOS while the app is open**

```markdown
## What changed

On iPhone, most text on the plan and forecast screens kept its old size when the text size changed while the app was open, until a restart (KI-15). iOS now uses the same fix as Android, as you and balmonderb approved.

- `TextSizeProvider` now runs on iOS and Android. Only web is left out.
- On iOS, the whole map marker is rebuilt when the text size changes. A marker there grows with its text but never shrinks, so labels moved off their points after going back to a smaller size.
- D-012 is updated and KI-15 is removed. We did not investigate why iOS keeps the old size, so D-012 says what to recheck after React Native upgrades.

**The two checks you asked for:**
- **Feedback window: done on the simulator.** All 14 texts take the new size, both larger and back to normal. The window stays open and the typed message is kept.
- **VoiceOver and "00000000": done on a real iPhone** (iPhone 17 Pro, iOS 27.3.1, by balmonderb). It is not read on the plan or forecast screen. The feedback window was not tried with VoiceOver; on the simulator, "00000000" is not in its accessibility tree.

**Tested:** iPhone 18 Pro simulator (iOS 27.2): plan and forecast screens, map labels, help window, feedback window and language menu. On the plan screen, also with the change made in the background.
**Tested by hand on the same iPhone:** text size with the app open (both screens, map labels, chosen places kept) and the language menu with VoiceOver, so KI-16 from #13 is removed.
**Not tested:** Android and web.

**Found, not fixed here:** at the accessibility text sizes the header does not fit on iPhone, also after a fresh start. Added to KI-13.

Task record: `docs/sdlc/tasks/2026-12-29-ios-text-size/`

## Checks

92 tests: 92 pass, 0 fail (`checks.md` in the task record)

- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test`

## Verify on each platform

**iOS**
- [x] VoiceOver on a real iPhone, before merging: swipe through the plan and forecast screens from the top. "00000000" is not read.
- [x] On a real iPhone, change the text size with the app open. The text on both screens takes the new size, and the map labels stay on their points after going back.

**Android** (the logic is unchanged, so a quick check is enough)
- [ ] Change the font size with the app open. The text on the plan and forecast screens and the map labels still take the new size.

**Web (if touched)**
- [ ] The plan and forecast screens open and look the same as before.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

## Release readiness
| Gate | Status | Evidence |
| --- | --- | --- |
| G1 Requirements ready | PASS | task.md, AC-1 to AC-7 |
| G2 Design ready | PASS | task.md "Design"; approved by both stakeholders |
| G3 Implementation complete | PASS | implementation.md |
| G4 Automated checks pass | not recorded yet | for the manager; checks.md is PASS at `01e1932` |
| G5 Acceptance verified | PASS in task.md | simulator, and a real iPhone with VoiceOver (2026-12-29); Android and web are open |
| G6 Review clear | not recorded yet | for the manager; review.md re-review of `01e1932`: APPROVE, no new findings |
| G7 Docs updated | not recorded yet | for the manager; this file |
| G8 Ready for review | not recorded yet | for the manager |

`app.json` `version`: no change, no store release is being prepared.

Final automated checks, with the documentation changes included:

## Automated checks

- Commit: `01e1932` on `fix/ios-text-size`
- Uncommitted changes: 3 uncommitted file(s) included: docs/knowledge/architecture.md, docs/knowledge/decisions.md, docs/knowledge/known-issues.md
- Run at: 2026-12-29T05:42:24.708Z · node v26.14.0 on darwin
- Produced by: `.claude/skills/quality-gates/scripts/run-gates.ts` (exit codes are real, not reported by an agent)

| Check | Command | Result | Exit | Time | Summary |
| --- | --- | --- | --- | --- | --- |
| lint | `npm run lint` | PASS | 0 | 0.9s | no problems |
| typecheck | `npm run typecheck` | PASS | 0 | 1.1s | no errors |
| test | `npm test` | PASS | 0 | 0.5s | 92 tests: 92 pass, 0 fail |

**Overall: PASS**

## Manual steps remaining
- [ ] Commit the documentation and task record.
- [ ] Push the branch and open the pull request.
- [x] VoiceOver check on a real iPhone (balmonderb, 2026-12-29).
- [ ] The other device checks in the pull request text.
- [ ] Merge into `main` after the device checks.

## Assumptions
None.
## Risks and open questions
- **non-blocking**: the cause on iOS was not investigated; D-012 lists what to recheck after React Native upgrades.
## Knowledge updates proposed
None beyond the updates above.
## Handoff notes
- Record G4, G6, G7 and G8 in task.md.
- The final check run was not saved to checks.md, so the clean run on `01e1932` stays in place.
