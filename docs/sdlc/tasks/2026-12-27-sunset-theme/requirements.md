# Requirements — 2026-12-27-sunset-theme
- Agent: requirements-analyst · Stage: 2 Requirements · Status: complete
- Inputs read: task.md, the five images in `reference/`, AGENTS.md, README.md, docs/sdlc/workflow.md, docs/knowledge/{decisions,known-issues,architecture,testing}.md, docs/HavaTakip-PRD.docx, docs/HavaTakip-UX-Flow-Spec.docx, app.json, `src/` screens, components, widgets and strings on `main`; the preview branch `preview/sunset-theme` (8c097bd) as evidence only; the PR #10 requirements (scope only); for the revision, PR #11 at `1a832f9` (`decisions.md` D-012, `src/hooks/`, `src/components/`, `src/app/_layout.tsx`)
- Date: 2026-12-27, revised 2026-12-28

## Changed on 2026-12-28
- **The warning banner on the result screen is removed.** balmonderb rejected it. The plain text weather summary stays (new FR-18, AC-28, AC-29). FR-11, AC-15, AC-16 and Q5 are removed; the other numbers did not change.
- **balmonderb accepted** the language codes, the round lamp button and the three result boxes. Baran has not answered Q1 or Q2 yet.
- **Icon art (Q3):** it was made with an AI tool. The tool and its terms are still to be recorded before a store release.
- **PR #11 changed:** NFR-2 and AC-24 now match its current code. Status bar icons are a new requirement (NFR-8, AC-30, AC-31).
- **Gaps closed:** the "arrive by" note stays on the result screen (FR-10, AC-32), the guide's step pictures are drawn too (FR-6, AC-19), and AC-4 and AC-20 are clearer.

## Summary for Baran and balmonderb

**What changes for the user**
- Every screen, both widgets, the opening screen and the app icon get the sunset look: purple, peach and cream in light mode, dark purple in dark mode.
- Weather warnings are easier to read. In the list and on the map, each one has a symbol as well as a color.
- Drawn icons replace the emoji on the screens.
- Three things behave differently:
  1. The header shows the language code (`TR`) without a flag.
  2. The lamp button (best departure time) is a small round button. Its label and a help line appear after it is tapped.
  3. The result screen shows duration, distance and arrival in three boxes.

**What does not change**
- The weather summary on the result screen (for example "3 noktada dikkat gerektiren hava") stays plain text. **The pictures still show it as a colored banner with a time; that banner will not be built.**
- Routes, forecasts, warning thresholds, stored data and the services the app calls.
- The shared text (WhatsApp and others) keeps its emoji.
- Light or dark mode still follows the phone. There is no theme switch in the app.

**What you must decide to approve these requirements (G1)**
- **Q1 (Baran):** Do you accept theme B and app icon 2? balmonderb chose them on 2026-12-27.
- **Q2 (Baran):** Do you accept the three behavior changes above, and do you agree to leave out the banner? balmonderb answered yes to the three changes and no to the banner on 2026-12-28.

The other questions (Q3, Q4, Q6 to Q9, at the end) do not block approval. If you don't answer one of Q4 and Q6 to Q9, we build its recommendation. Q3 must be answered before a store release.

**What has been checked so far:** a preview, on the iPhone 18 Pro simulator only, in light and dark. Not checked: Android, web, a real iPhone, large text, VoiceOver, TalkBack.

**Pictures:** [all screens](reference/design-screens.jpg), [colors, icons, widgets](reference/design-colors-icons.jpg), preview [light 1](reference/preview-light-1.jpg), [light 2](reference/preview-light-2.jpg), [dark](reference/preview-dark.jpg). "Geçmişi temizle" and "Gizlilik politikası" in the design belong to PR #10, not to this task. The warning banner in the pictures is rejected.

## Outcome
Drivers check HavaTakip quickly, often in poor light, to see where the weather on their route is bad. The app needs one finished look that is readable in light and dark mode, and warnings that work for people who don't see the colors well or use a screen reader. It also needs an icon and opening screen ready for the stores.

## Current behavior
- **Colors:** blue accent on white or black (`src/constants/theme.ts`). The four severity colors are the same in both modes.
- **Caution orange `#E08A00` is hard to see in light mode:** its contrast is 2.7:1 on white and 2.1:1 on a selected row. The usual minimum is 4.5:1 for text and 3:1 for symbols.
- **Severity is shown by color alone** in the list (left border), on map labels (border) and in widget rows (`src/app/result.tsx`, `src/components/route-map.tsx`, `src/widgets/`). Screen readers get the weather but not the severity.
- **Icons are emoji or characters:** weather (`describe` in `src/lib/weather.ts`), 💡, 💬, `‹`, `✓`, `✕`.
- **Header:** flag, language code and ▾. The menu shows flags too (`src/components/app-header.tsx`).
- **Lamp button:** always shows its label (`src/components/suggest-button.tsx`).
- **Result screen:** times, distance and duration share one line of text. A trip planned by arrival time also shows a note (latest departure, or that it is too late). The weather summary is plain bold text (`src/app/result.tsx:126-135`).
- **App icon and splash:** blue `#1769C2`, the same splash in both modes (`app.json`, `src/components/opening-screen.tsx`).

## Scope
**In scope**
- All screens and overlays: Plan, Result (with its loading, error and "incomplete" states), language menu, guide, feedback, suggestion card, opening screen.
- iOS and Android widgets; the web version, including its map.
- App icon, Android adaptive icon, splash and favicon.
- New and changed texts in all 6 languages.

**Out of scope**
- "Clear history" and the privacy policy link (PR #10).
- A theme switch in the app, or other themes.
- Changes to the shared text, the warning rules, routing or stored data.
- The warning banner on the result screen (rejected by balmonderb, 2026-12-28).
- Custom map colors. The map keeps the provider's own look.
- Separate dark or tinted iPhone home-screen icons.
- New dependencies, including `react-native-svg`.

## Functional requirements
The design images are the reference for layout and color. Where they differ from this document, this document wins. In particular, the images show a warning banner on the result screen; it must not be built (FR-18). Sample texts in the images are not requests to reword existing texts.

**Colors and mode**
- **FR-1** Every screen and overlay in scope uses the theme B colors from the design. No old blue accent or old severity color remains.
- **FR-2** Light or dark follows the system setting, also when it changes while the app is open.

**Warnings**
- **FR-3** Severity is never shown by color alone:

  | Severity | Symbol | List row | Map label |
  | --- | --- | --- | --- |
  | Good | check mark | yes (Q4) | color only; no symbol means no warning |
  | Caution | triangle | yes | yes |
  | Danger | octagon | yes | yes |
  | No forecast | question-mark weather icon | with the text "No forecast" | yes |

  The route line on the map may use color only, because the labels and the list repeat the information. This applies to the web map too. The weather summary names the severity in words (FR-18).
- **FR-4** VoiceOver and TalkBack say the severity ("caution", "danger") for list rows and map labels, together with the weather.

**Icons**
- **FR-5** On the screens, 19 drawn weather icons replace the weather emoji, each in a light and a dark version. Clear, mostly clear and partly cloudy have night versions. This covers the list, the map labels (phone and web) and the guide.
- **FR-6** Drawn icons replace the emoji and characters used as button symbols (💡, 💬, `‹`, `▾`, `✓`, `✕`) and the emoji picture of each guide step. `?`, `−` and `+` are ordinary characters and may stay.
- **FR-7** The shared text stays exactly as it is today, emoji included.

**Header and lamp button**
- **FR-8** The header button and the language menu show language codes instead of flags. The menu still shows each language's own name and marks the current one.
- **FR-9** The lamp button is a round button showing only the lamp. A tap starts the search, as today, and the button then also shows its label and a help line. When the result card closes, it is round again. Screen readers always hear the label.

**Result screen**
- **FR-10** Under the title: the departure day and time, then three boxes with duration, distance and arrival. If arrival is on another day, its box includes the weekday. For a trip planned by arrival time, today's note (latest departure, or too late) stays below the boxes with today's text; the "too late" version keeps the error color.
- **FR-11** Removed 2026-12-28 (balmonderb rejected the banner).
- **FR-12** The list overlaps the bottom of the map with rounded corners. "Maps/Legal" (iOS), the Google logo (Android) and "© OpenStreetMap" (web) stay fully visible.
- **FR-18** The weather summary stays as it is today: the same plain text with the same content, in the theme's normal text color. It has no colored background, no severity color, no symbol and no time of the first worst point.

**Guide**
- **FR-13** The guide's texts match the new look. The "Read the forecast" step explains the symbols as well as the colors. The lamp and feedback steps no longer use 💡 and 💬 in their text.

**Widgets**
- **FR-14** Both widgets use the theme colors in light and dark. Caution and danger rows carry a text symbol as well as a color, wherever the widget shows severity per row. Weather icons stay emoji unless the design stage shows that the drawn icons work without a new dependency (Q6).

**App icon and opening**
- **FR-15** App icon 2 is used on both platforms. Android gets background, foreground and single-color (themed icon) layers.
- **FR-16** The splash background is `#7A2F86` in light and `#1C1226` in dark mode. The app's own opening screen uses the same colors, so there is no color jump.

**Texts**
- **FR-17** Every new or changed text exists in tr, en, es, fr, hi and zh: departure line, three box titles, lamp help line, spoken severity, guide steps.

## Non-functional requirements
- **NFR-1 Contrast.** In both modes: text at least 4.5:1; symbols and borders that carry meaning at least 3:1. An automated test checks the color pairs the app uses, so a later color change cannot break this unnoticed. Decorative lines and disabled controls are exempt.
- **NFR-2 Large text.** At the largest system text size, no text is lost and every button stays reachable. PR #11's Android fixes (D-012 on its branch) stay and also cover new parts:
  - text on screens uses `ThemedText`, which has `key={useTextSizeKey()}`; a plain `Text`, as in the map labels, needs the same key;
  - `TextSizeProvider` stays around the app, outside the `Stack`;
  - the guide, feedback and language menu modals keep `key={scale}` (Android only) and `onShow={useModalStatusBar()}`. A new modal needs both.

  Words that wrap in the middle at the largest size (KI-13 on PR #11's branch: app name, list times) are a known issue, not part of this task.
- **NFR-3 Touch.** Every control has a touch area of at least 44 × 44.
- **NFR-4 Platforms.** Works on iOS and Android; web still builds and is usable (D-004).
- **NFR-5 Reliability.** PR #11's `ErrorBoundary` and `parseTripRequest` on the result screen stay. Icons ship inside the app, so they also show offline.
- **NFR-6 Privacy.** No new data is collected, stored or sent.
- **NFR-7 Release.** The icon and splash changes need a new native build on both platforms. An over-the-air update is not enough.
- **NFR-8 Status bar.** The clock and icons in the status bar are readable on every screen and modal: dark on the light theme, light on the dark theme. On Android they are light on the opening screen in both modes. PR #11's status bar code (`_layout.tsx`, `opening-screen.tsx`, `useModalStatusBar`) stays.

## Acceptance criteria
"Phones" means `manual-ios` and `manual-android`: the check is done on both.

| ID | Given / When / Then | Verify | Covers |
| --- | --- | --- | --- |
| AC-1 | Given the light and dark colors, when the test computes contrast for every text pair in use (including severity-colored text, such as the widget status line), then each is at least 4.5:1 | auto | NFR-1 |
| AC-2 | Given the same colors, when the test checks severity symbols and field borders on the backgrounds they appear on, then each is at least 3:1 | auto | NFR-1 |
| AC-3 | Given the app and widget source, when the test searches for the old accent and severity color values, then none is found; and the widget colors equal the theme colors | auto | FR-1, FR-14 |
| AC-4 | Given each screen and overlay in scope, when opened in light and in dark, then it matches the design images, apart from the PR #10 items, the warning banner (AC-29) and other differences stated in this document | phones, manual-web | FR-1, FR-6 |
| AC-5 | Given the app is open, when the system switches between light and dark, then colors and weather icons change without a restart | phones | FR-2 |
| AC-6 | Given any weather code from 0 to 99, day or night, or no forecast, when the icon is chosen, then it is one of the 19 names and its light and dark files exist | auto | FR-5 |
| AC-7 | Given clear, mostly clear or partly cloudy weather at night, when the icon is chosen, then it is the night version | auto | FR-5 |
| AC-8 | Given a route with good, caution and danger points, when the result opens, then list and map show the FR-3 symbols, and can be read with the screen set to grayscale | phones, manual-web | FR-3 |
| AC-9 | Given that route and VoiceOver or TalkBack, when a caution or danger row or map label gets focus, then weather and severity are spoken | phones | FR-4 |
| AC-10 | Given a trip with good, danger and missing points, when the shared text is built, then it is identical to the text built before this change | auto | FR-7 |
| AC-11 | Given the header, when the language menu opens and another language is picked, then codes and names show, no flag shows, and all texts change | phones | FR-8 |
| AC-12 | Given the Plan screen, when the lamp is tapped, then label, help line and result card appear; when the card is closed, then only the round lamp remains | phones | FR-9 |
| AC-13 | Given a screen reader, when the untapped lamp gets focus, then its full label is spoken | phones | FR-9 |
| AC-14 | Given a trip arriving the same day, and one arriving the next day, when the box values are built, then the arrival has no weekday in the first case and has it in the second | auto | FR-10 |
| AC-15 | Removed 2026-12-28 (balmonderb rejected the banner) | – | – |
| AC-16 | Removed 2026-12-28 (balmonderb rejected the banner) | – | – |
| AC-17 | Given the result screen, when the map has loaded, then the provider's logo or legal text is fully visible above the list | phones, manual-web | FR-12 |
| AC-18 | Given all 6 languages, when the texts are checked, then every new key exists and is not empty, and no guide text contains 💡 or 💬 | auto | FR-13, FR-17 |
| AC-19 | Given the guide in each language, when all steps are read, then every step has a drawn picture instead of an emoji, and "Read the forecast" names the caution and danger symbols | phones | FR-6, FR-13 |
| AC-20 | Given a planned trip whose next points include a caution and a danger point, when the Android widget and the medium iPhone widget are on the home screen, in light and in dark, then they use the theme colors, and the caution and danger entries each have a symbol; the small iPhone widget uses the theme colors and names the worst severity in its status line | phones | FR-14 |
| AC-21 | Given `app.json`, when the test reads it, then all icon and splash files exist, the app icon is 1024 × 1024 without transparency, and the splash colors equal the opening screen's colors | auto | FR-15, FR-16 |
| AC-22 | Given a new native build, when installed, then icon 2 shows on the home screen; on Android also as a round, square and themed icon, with nothing important cut off | phones | FR-15, NFR-7 |
| AC-23 | Given that build, when the app starts in light and in dark, then the splash color is correct, the logo is not cut off, and there is no color jump | phones | FR-16 |
| AC-24 | Given the largest system text size, when each screen and modal is opened, and when the text size (on Android also the display size) changes while the app is open, once with each modal open, then all text takes the new size, no text is lost and every button is reachable | phones | NFR-2 |
| AC-25 | Given the finished change, when lint, typecheck and all tests run, then they pass, PR #11's tests are unchanged, and `package.json` has no new dependency | auto | NFR-4, NFR-5 |
| AC-26 | Given airplane mode, when a trip is requested, then the themed error message and the retry button show, with their icons | phones | NFR-5 |
| AC-27 | Given each control on every screen, when its touch area is measured (style plus `hitSlop`), then it is at least 44 × 44 | manual-ios | NFR-3 |
| AC-28 | Given an all-good trip and a trip with danger, caution and missing points, when the summary is built in each of the 6 languages, then it is identical to the text built before this change | auto | FR-18 |
| AC-29 | Given an all-good trip and a trip with a caution or danger point, when the result opens in light and in dark, then the summary is plain text in the normal text color, with no colored background, symbol or time | phones, manual-web | FR-18 |
| AC-30 | Given the light and then the dark theme, when Plan and Result are open, then the status bar icons are dark on the light theme and light on the dark theme; on Android they are light on the opening screen in both | phones | NFR-8 |
| AC-31 | Given Android 12, 13 or 14 in the light theme, when the guide, the feedback window and the language menu are opened one after another, then the status bar icons are dark and readable in each and after closing it; when the system switches to dark while one is open, then they become light | manual-android | NFR-8, NFR-2 |
| AC-32 | Given a trip planned by arrival time, once reachable and once too late, when the result opens, then the note shows below the boxes with today's text, in the error color only when too late | phones | FR-10 |

NFR-6 has no device check: code review (G6) confirms that no request or storage key was added.

## Impact
| Area | Files / items | Change expected |
| --- | --- | --- |
| Colors | `src/constants/theme.ts` | New light and dark colors; `SeverityColors` replaced by per-mode colors |
| Screens | `src/app/index.tsx`, `src/app/result.tsx` | Cards, boxes, list, overlap; the summary only gets the new text color |
| Components | all visual files in `src/components/`, including both map files | Restyle; new shared icon and card parts |
| Logic | `src/lib/weather.ts`, `src/lib/trip-text.ts` | Icon choice, box values. `summarize`, `tripTimes` and `arrivalNote` also build the shared text, so their output stays the same (FR-7) |
| Texts | `src/lib/strings.ts`, `src/lib/locales/*.ts` | New keys and changed guide steps, in 6 languages |
| Widgets | `src/widgets/trip-widget.{ios,android}.tsx` | Colors, row symbol |
| Native config | `app.json`, `assets/images/` | Icon, adaptive icon, splash. About 1.1 MB more image files (0.28 → 1.39 MB in the preview) |
| Tests | `tests/features.test.ts:166` | It requires a flag for every language. It changes only if the design stage removes the flags from the language list |
| README | "Dil", "Daha iyi kalkış önerisi", "Geri bildirim", "Widget", "Logo" | Describe the new header, lamp, feedback icon and icon source files |
| Storage, services, permissions | – | No change |

**Dependencies**
- **PR #11** (`fix/android-release-defects`) must be merged before implementation starts. It changes the same screens, and as of 2026-12-28 (head `1a832f9`) it is not in `main`.
- **PR #10** (privacy policy) is separate. Whichever lands second styles PR #10's link and "clear history" button with this theme.
- **New development builds** are needed on both machines to check the icon, splash and widgets.

## Conflicts with existing decisions or docs
- **Flags (blocking until Baran answers Q2).** The UX spec asks for a language button and menu with flags. The design uses codes. Options: (a) codes only; (b) keep the flags. Recommendation: (a). A flag stands for a country, not a language, and it is another emoji that looks different on each phone. balmonderb accepted (a) on 2026-12-28; Baran has not answered.
- **Lamp button: no conflict.** The UX spec describes round floating buttons, so the design is closer to it than today's app.
- **Warning banner: the design images disagree with this document.** balmonderb rejected the banner on 2026-12-28, so this document wins (FR-18). Baran is asked in Q2.
- **`decisions.md` and the PRD: no conflict.** D-012 (on PR #11's branch) sets rules for text and modals; NFR-2 follows them. This theme becomes a new decision once Q1 and Q2 are answered.

## Recommended track
L — it changes `app.json`, needs a new native build and restyles every screen.

## Assumptions
- The exact color values are the ones in the design image, which the preview also uses. My calculation from the preview's color file gives a minimum of 4.53:1 for text pairs, with one exception: light-mode green on a selected row is 4.29:1. Green may be a symbol there, but not text.
- The preview is evidence that the look is possible, not finished work. It does not yet meet these requirements:
  - it shows the rejected warning banner;
  - it has no contrast test;
  - the web map still uses emoji, has no warning symbols, and its attribution is probably covered by the list (read from the code, not tried);
  - severity is not spoken;
  - widget rows show severity by color only;
  - the guide still says 💡, 💬 and "orange means caution".
- The good, caution and danger rules (`severityOf`) stay as they are.

## Risks and open questions

**Blocking G1**

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| Q1 | Baran: do you accept theme B and app icon 2? (balmonderb chose both on 2026-12-27) | (a) yes; (b) discuss A or C, or another icon | (a). The preview shows that it works on the iPhone simulator in both modes |
| Q2 | Baran: do you accept the three behavior changes (language codes, round lamp, three boxes), and do you agree to leave out the warning banner? (balmonderb, 2026-12-28: yes to the three, no to the banner) | (a) yes to all of this; (b) name what you want different, and you and balmonderb settle it together | (a). One drawback: before the first tap, a new user sees only a lamp. The guide explains it |

**Not blocking G1** (without an answer to Q4 and Q6 to Q9, the recommendation is built; Q3 blocks a store release)

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| Q3 | The icon art (app, weather and button icons) was made with an AI tool (answered 2026-12-28). **Still open, and needed before a store release:** which tool, and do its terms allow commercial use in a published app? Neither is recorded, so the right to publish the art is not confirmed | (a) name the tool, check its terms and record both in the repo; (b) if the tool is unknown or its terms do not allow it, replace the art | (a) |
| Q4 | Should good rows in the list show a check mark? The design has it, the preview does not | (a) yes; (b) only warnings get a symbol | (a), as in the design |
| Q5 | Removed 2026-12-28 (balmonderb rejected the banner) | – | – |
| Q6 | What if the widgets cannot show the drawn icons? Nobody has checked this yet | (a) keep emoji there; (b) delay the theme until it works | (a) |
| Q7 | Lamp help line: in tr, en, fr and hi it promises a *drier* time, but the app looks for fewer warnings of any kind (wind, fog, snow, rain) | (a) "better weather" in all 6 languages; (b) keep "drier" | (a). It is accurate, and es and zh already say it |
| Q8 | Who checks the new es, fr, hi and zh texts? (KI-7 is still open) | (a) a native speaker before release; (b) accept machine translation for now | (b) for this task, (a) before a store release |
| Q9 | Should the iPhone icon also get dark and tinted versions? | (a) later; (b) now | (a). It is not in the design |

**Risks**
- **Android is untested.** Check first on the emulator: map labels (images inside map markers may appear late or blank), the Google logo above the list, shadows, and the splash logo (Android 12 and later crops it to a circle).
- **The map may stay light in dark mode on Android.** That is acceptable, but the labels must stay readable on it.
- **Caution and danger look similar in light mode** (dark orange and red of almost equal brightness), so the triangle and octagon must be clear even at map-label size.
- **Longer languages** may not fit the three boxes or the lamp label. Check es, fr and hi.
- **iPhone status bar on the opening screen** (optional suggestion): PR #11 sets light icons there on Android only. Check on the iPhone whether dark icons are hard to see on the purple background in light mode.
- **Merge conflicts** are likely if implementation starts before PR #11 is merged.

## Knowledge updates proposed
- `decisions.md`: theme B and app icon 2, severity always color plus symbol, language codes instead of flags (replaces the UX spec on this point). Add after G1.
- `known-issues.md`: extend KI-2 (the UX spec still shows flags and emoji buttons). Add the open part of Q3 (AI tool and its terms) if it is still open at release.
- `testing.md`: the contrast test, and the rule that a new color pair must be added to it.
- `architecture.md`: the emoji (shared text) and drawn icon (screens) split, and the new shared components.

## Handoff notes
For the manager:
- Ask Baran Q1 and Q2, and send them the five images. Baran does not have the preview branch. Tell them that the images still show the rejected banner.
- Q3: ask balmonderb for the name of the AI tool and its terms before a store release.
- Record the answers in task.md. Implementation waits for PR #11.

For the architect:
- `src/constants/theme.ts` imports `react-native` and `global.css`, so `node --test` cannot load it. The color values must be importable without them for AC-1, AC-2 and AC-21.
- Code outside the widget function's body is not carried into the widget, so its colors are written there a second time. AC-3 guards against the two copies drifting apart.
- Find out early whether `expo-widgets` can show bundled images (Q6).
- The box values (duration, distance, arrival with weekday) belong in `src/lib/` so that AC-14 can be automated. `tripTimes` must keep its output, because the shared text uses it (AC-10).
- Drawn pictures are needed for all 7 guide steps (FR-6). The design images show only the first one.
- New text and modals follow the NFR-2 rules. Read D-012 on PR #11's branch, or in `decisions.md` once it is merged.
