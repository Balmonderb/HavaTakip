# Release — 2026-12-29-three-languages
- Agent: docs-release-engineer · Stage: 8–9 · Status: complete
- Inputs read: task.md, implementation.md, commits `1eeb7cb` and `451cccf`, docs/knowledge/{decisions,known-issues,architecture}.md, README.md
- Date: 2026-12-29

## Documentation updated
| File | What changed |
| --- | --- |
| `docs/knowledge/decisions.md` | D-013 added; D-005 marked as superseded |
| `docs/knowledge/known-issues.md` | KI-19 removed (French only). KI-17 updated: fixed, open until checked on Android. KI-7: only Spanish. KI-1 and KI-2: language lists |
| `docs/knowledge/architecture.md` | Languages in the `strings.ts` row |
| `README.md` | "Dil" section |

## Release notes
**Türkçe**
- Uygulama artık Türkçe, İngilizce ve İspanyolca. Fransızca, Hintçe ve Çince kaldırıldı.
- Kaldırılan bir dili seçtiyseniz uygulama telefonunuzun dil sırasındaki ilk desteklenen dilde, yoksa İngilizce açılır. Dili üstteki düğmeden değiştirebilirsiniz.
- Dil menüsü çok büyük yazı boyutlarında da düzgün görünür.

**English**
- The app is now in Turkish, English and Spanish. French, Hindi and Chinese were removed.
- If you had chosen a removed language, the app opens in the first supported language in your phone's list, or in English. You can change it with the button at the top.
- The language menu is now readable at very large text sizes too.

## Pull request description
Title: **Keep only Turkish, English and Spanish**

```markdown
## What changed

French, Hindi and Chinese are removed, as agreed on PR #12. There is less text to translate and check, and only Spanish still needs a native reviewer.

If someone had chosen a removed language, the app uses the first supported language in the phone's list, or English, until they choose again. That code already existed and did not change.

The docs are updated: D-013 replaces D-005, and KI-19 (French only) is removed.

The language menu is also fixed for very large text (KI-17). Its box was too short, and the names broke into pieces. Now the box grows with the names. KI-17 stays open until it is checked on Android.

Task record: `docs/sdlc/tasks/2026-12-29-three-languages/`

## Checks

Results are in `checks.md` in the task record.

- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test` (111 pass)

## Verify on each platform

No platform-specific code changed, but the menu layout did.

**iOS** (iPhone 18 Pro simulator, iOS 27.2; not tried on a real iPhone)
- [x] The language menu shows Türkçe, English and Español, with no empty space
- [x] All 3 rows are readable and inside the box at the default size, the largest normal size and all five accessibility text sizes
- [x] French chosen in the old version, then this version installed over it: the app opens in the phone's first supported language, or English
- [x] A newly chosen language is kept after a restart

**Android** (Baran)
- [ ] The language menu shows Türkçe, English and Español, with no empty space
- [ ] At font size 2.0, all 3 rows are inside the menu box and TalkBack reaches each one (KI-17). Please also try the largest display size
- [ ] At normal font size the menu looks the same as before
- [ ] In the version before this change, choose French and install this version over it without deleting the app. It opens in the phone's first supported language, or English
- [ ] Then choose a language, close the app and open it again. The choice is kept

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

## Release readiness
| Gate | Status | Evidence |
| --- | --- | --- |
| G1 Requirements ready | PASS | task.md gate table |
| G2 Design ready | PASS | task.md gate table |
| G3 Implementation complete | PASS | implementation.md |
| G4 Automated checks pass | PASS | [checks.md](checks.md) |
| G5 Acceptance verified | PASS | task.md "Acceptance evidence"; Android steps below are not run yet |
| G6 Review clear | PASS | [review.md](review.md) |
| G7 Docs updated | PASS | this file |
| G8 Ready for review | PASS | final checks on the committed code |

Final automated checks: [checks.md](checks.md).

## Manual steps remaining
- [ ] Android checks from the pull request text (Baran)
- [ ] After the KI-17 check on Android: remove KI-17, or keep it with the new result
- [ ] Push the branch and open the pull request
- [ ] Merge into `main`, before the sunset theme work continues (order agreed on PR #12)

`version` in `app.json` (1.0.0) does not need a bump for this pull request; decide it when a release is prepared.

## Assumptions
None.
## Risks and open questions
- **non-blocking**: the fallback for a removed language has no automated test, only `isLanguage` has (implementation.md). The device checks cover it.
- **non-blocking**: the sunset theme requirements (PR #12) still ask for texts in all 6 languages; update them to D-013. The privacy policy plans (PR #10) were not checked in detail.
## Knowledge updates proposed
None; all are applied.
## Handoff notes
- `main` with PR #10 and PR #15 was merged into this branch; the conflicts were only in decisions.md and known-issues.md.
