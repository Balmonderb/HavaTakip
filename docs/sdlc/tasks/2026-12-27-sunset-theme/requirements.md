# Requirements — 2026-12-27-sunset-theme
- Agent: requirements-analyst · Stage: 2 Requirements · Status: complete
- Inputs read: task.md, the five images in `reference/`, AGENTS.md, README.md, docs/sdlc/workflow.md, docs/knowledge/{decisions,known-issues,architecture,testing}.md, docs/HavaTakip-PRD.docx, docs/HavaTakip-UX-Flow-Spec.docx, app.json, `src/` screens, components, widgets and strings on `main`; the preview branch `preview/sunset-theme` (8c097bd) as evidence only; the PR #10 requirements (scope only)
- Date: 2026-12-27

## Summary for Baran and balmonderb

**What changes for the user**
- Every screen, both widgets, the opening screen and the app icon get the sunset look: purple, peach and cream in light mode, dark purple in dark mode.
- Weather warnings are easier to read. Each one has a symbol as well as a color.
- Drawn icons replace the emoji on the screens.
- Four things behave differently:
  1. The header shows the language code (`TR`) without a flag.
  2. The lamp button (best departure time) is a small round button. Its label and a help line appear after it is tapped.
  3. The result screen shows duration, distance and arrival in three boxes.
  4. The result screen has a warning banner with the time of the first worst point.

**What does not change**
- Routes, forecasts, warning thresholds, stored data and the services the app calls.
- The shared text (WhatsApp and others) keeps its emoji.
- Light or dark mode still follows the phone. There is no theme switch in the app.

**What you must decide to approve these requirements (G1)**
- **Q1:** Do you both accept theme B and app icon 2? balmonderb chose them. Baran has not seen them yet.
- **Q2:** Do you both accept the four behavior changes above?

Q3 to Q9 (at the end) do not block approval. If you don't answer one, we build its recommendation.

**What has been checked so far:** a preview, on the iPhone 18 Pro simulator only, in light and dark. Not checked: Android, web, a real iPhone, large text, VoiceOver, TalkBack.

**Pictures:** [all screens](reference/design-screens.jpg), [colors, icons, widgets](reference/design-colors-icons.jpg), preview [light 1](reference/preview-light-1.jpg), [light 2](reference/preview-light-2.jpg), [dark](reference/preview-dark.jpg). "Geçmişi temizle" and "Gizlilik politikası" in the design belong to PR #10, not to this task.

## Outcome
Drivers check HavaTakip quickly, often in poor light, to see where the weather on their route is bad. The app needs one finished look that is readable in light and dark mode, and warnings that work for people who don't see the colors well or use a screen reader. It also needs an icon and opening screen ready for the stores.

## Current behavior
- **Colors:** blue accent on white or black (`src/constants/theme.ts`). The four severity colors are the same in both modes.
- **Caution orange `#E08A00` is hard to see in light mode:** its contrast is 2.7:1 on white and 2.1:1 on a selected row. The usual minimum is 4.5:1 for text and 3:1 for symbols.
- **Severity is shown by color alone** in the list (left border), on map labels (border) and in widget rows (`src/app/result.tsx`, `src/components/route-map.tsx`, `src/widgets/`). Screen readers get the weather but not the severity.
- **Icons are emoji or characters:** weather (`describe` in `src/lib/weather.ts`), 💡, 💬, `‹`, `✓`, `✕`.
- **Header:** flag, language code and ▾. The menu shows flags too (`src/components/app-header.tsx`).
- **Lamp button:** always shows its label (`src/components/suggest-button.tsx`).
- **Result screen:** times, distance and duration share one line of text. The weather summary is plain text.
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
- Custom map colors. The map keeps the provider's own look.
- Separate dark or tinted iPhone home-screen icons.
- New dependencies, including `react-native-svg`.

## Functional requirements
The design images are the reference for layout and color. Where they differ from this document, this document wins. Sample texts in the images are not requests to reword existing texts.

**Colors and mode**
- **FR-1** Every screen and overlay in scope uses the theme B colors from the design. No old blue accent or old severity color remains.
- **FR-2** Light or dark follows the system setting, also when it changes while the app is open.

**Warnings**
- **FR-3** Severity is never shown by color alone:

  | Severity | Symbol | List row | Map label | Banner |
  | --- | --- | --- | --- | --- |
  | Good | check mark | yes (Q4) | color only; no symbol means no warning | yes |
  | Caution | triangle | yes | yes | yes |
  | Danger | octagon | yes | yes | yes |
  | No forecast | question-mark weather icon | with the text "No forecast" | yes | clock symbol, with the text |

  The route line on the map may use color only, because the labels and the list repeat the information. This applies to the web map too.
- **FR-4** VoiceOver and TalkBack say the severity ("caution", "danger") for list rows and map labels, together with the weather.

**Icons**
- **FR-5** On the screens, 19 drawn weather icons replace the weather emoji, each in a light and a dark version. Clear, mostly clear and partly cloudy have night versions. This covers the list, the map labels (phone and web) and the guide.
- **FR-6** Drawn icons replace the emoji and characters used as button symbols.
- **FR-7** The shared text stays exactly as it is today, emoji included.

**Header and lamp button**
- **FR-8** The header button and the language menu show language codes instead of flags. The menu still shows each language's own name and marks the current one.
- **FR-9** The lamp button is a round button showing only the lamp. A tap starts the search, as today, and the button then also shows its label and a help line. When the result card closes, it is round again. Screen readers always hear the label.

**Result screen**
- **FR-10** Under the title: the departure day and time, then three boxes with duration, distance and arrival. If arrival is on another day, its box includes the weekday.
- **FR-11** A banner shows today's summary text in the color and with the symbol of the worst severity on the route (danger, then caution, then no forecast, then good). Unless everything is good, it also shows the time of the first point with that severity, with the weekday if it is not the departure day (Q5).
- **FR-12** The list overlaps the bottom of the map with rounded corners. "Maps/Legal" (iOS), the Google logo (Android) and "© OpenStreetMap" (web) stay fully visible.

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
- **NFR-2 Large text.** At the largest system text size, no text is lost and every button stays reachable. PR #11's Android fixes stay: `key={fontScale}` on `ThemedText` and map labels, `key={scale}` on the modals.
- **NFR-3 Touch.** Every control has a touch area of at least 44 × 44.
- **NFR-4 Platforms.** Works on iOS and Android; web still builds and is usable (D-004).
- **NFR-5 Reliability.** PR #11's `ErrorBoundary` and `parseTripRequest` on the result screen stay. Icons ship inside the app, so they also show offline.
- **NFR-6 Privacy.** No new data is collected, stored or sent.
- **NFR-7 Release.** The icon and splash changes need a new native build on both platforms. An over-the-air update is not enough.

## Acceptance criteria
"Phones" means `manual-ios` and `manual-android`: the check is done on both.

| ID | Given / When / Then | Verify | Covers |
| --- | --- | --- | --- |
| AC-1 | Given the light and dark colors, when the test computes contrast for every text pair in use (including severity text on its banner background), then each is at least 4.5:1 | auto | NFR-1 |
| AC-2 | Given the same colors, when the test checks severity symbols and field borders on the backgrounds they appear on, then each is at least 3:1 | auto | NFR-1 |
| AC-3 | Given the app and widget source, when the test searches for the old accent and severity color values, then none is found; and the widget colors equal the theme colors | auto | FR-1, FR-14 |
| AC-4 | Given each screen and overlay in scope, when opened in light and in dark, then it matches the design images, apart from the PR #10 items | phones, manual-web | FR-1, FR-6 |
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
| AC-15 | Given points of mixed severity, when the banner is built, then it uses the worst severity and the time of the first such point; if all are good, it shows no time | auto | FR-11 |
| AC-16 | Given a first worst point after midnight, when the banner is built, then its time includes the weekday | auto | FR-11 |
| AC-17 | Given the result screen, when the map has loaded, then the provider's logo or legal text is fully visible above the list | phones, manual-web | FR-12 |
| AC-18 | Given all 6 languages, when the texts are checked, then every new key exists and is not empty, and no guide text contains 💡 or 💬 | auto | FR-13, FR-17 |
| AC-19 | Given the guide in each language, when "Read the forecast" is read, then it names the caution and danger symbols | phones | FR-13 |
| AC-20 | Given a planned trip with a caution point, when the widget is on the home screen, in light and in dark, then it uses the theme colors and the caution row has a symbol | phones | FR-14 |
| AC-21 | Given `app.json`, when the test reads it, then all icon and splash files exist, the app icon is 1024 × 1024 without transparency, and the splash colors equal the opening screen's colors | auto | FR-15, FR-16 |
| AC-22 | Given a new native build, when installed, then icon 2 shows on the home screen; on Android also as a round, square and themed icon, with nothing important cut off | phones | FR-15, NFR-7 |
| AC-23 | Given that build, when the app starts in light and in dark, then the splash color is correct, the logo is not cut off, and there is no color jump | phones | FR-16 |
| AC-24 | Given the largest system text size, when each screen is opened, and when the text size changes while the app is open, then no text is lost and every button is reachable | phones | NFR-2 |
| AC-25 | Given the finished change, when lint, typecheck and all tests run, then they pass, PR #11's tests are unchanged, and `package.json` has no new dependency | auto | NFR-4, NFR-5 |
| AC-26 | Given airplane mode, when a trip is requested, then the themed error message and the retry button show, with their icons | phones | NFR-5 |
| AC-27 | Given each control on every screen, when its touch area is measured (style plus `hitSlop`), then it is at least 44 × 44 | manual-ios | NFR-3 |

NFR-6 has no device check: code review (G6) confirms that no request or storage key was added.

## Impact
| Area | Files / items | Change expected |
| --- | --- | --- |
| Colors | `src/constants/theme.ts` | New light and dark colors; `SeverityColors` replaced by per-mode colors |
| Screens | `src/app/index.tsx`, `src/app/result.tsx` | Cards, boxes, banner, list, overlap |
| Components | all visual files in `src/components/`, including both map files | Restyle; new shared icon, banner and card parts |
| Logic | `src/lib/weather.ts`, `src/lib/trip-text.ts` | Icon choice, box values, worst point |
| Texts | `src/lib/strings.ts`, `src/lib/locales/*.ts` | New keys and changed guide steps, in 6 languages |
| Widgets | `src/widgets/trip-widget.{ios,android}.tsx` | Colors, row symbol |
| Native config | `app.json`, `assets/images/` | Icon, adaptive icon, splash. About 1.1 MB more image files (0.28 → 1.39 MB in the preview) |
| Tests | `tests/features.test.ts:166` | It requires a flag for every language. It changes only if the design stage removes the flags from the language list |
| README | "Dil", "Daha iyi kalkış önerisi", "Geri bildirim", "Widget", "Logo" | Describe the new header, lamp, feedback icon and icon source files |
| Storage, services, permissions | – | No change |

**Dependencies**
- **PR #11** (`fix/android-release-defects`) must be merged before implementation starts. It changes the same screens, and as of today it is not in `main`.
- **PR #10** (privacy policy) is separate. Whichever lands second styles PR #10's link and "clear history" button with this theme.
- **New development builds** are needed on both machines to check the icon, splash and widgets.

## Conflicts with existing decisions or docs
- **Flags (blocking, part of Q2).** The UX spec asks for a language button and menu with flags. The design uses codes. Options: (a) codes only; (b) keep the flags. Recommendation: (a). A flag stands for a country, not a language, and it is another emoji that looks different on each phone.
- **Lamp button: no conflict.** The UX spec describes round floating buttons, so the design is closer to it than today's app.
- **`decisions.md` and the PRD: no conflict.** This theme becomes a new decision once Q1 is answered.

## Recommended track
L — it changes `app.json`, needs a new native build and restyles every screen.

## Assumptions
- The exact color values are the ones in the design image, which the preview also uses. My calculation from the preview's color file gives a minimum of 4.53:1 for text pairs, with one exception: light-mode green on a selected row is 4.29:1. Green may be a symbol there, but not text.
- The preview is evidence that the look is possible, not finished work. It does not yet meet these requirements:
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
| Q1 | Do you both accept theme B and app icon 2? | (a) yes; (b) discuss A or C, or another icon | (a). The preview shows that it works on the iPhone simulator in both modes |
| Q2 | Do you both accept the four behavior changes: language codes, round lamp, three boxes, warning banner? | (a) all four; (b) name the ones to drop | (a). One drawback: before the first tap, a new user sees only a lamp. The guide explains it |

**Not blocking G1** (without an answer, the recommendation is built)

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| Q3 | Who made the icon art (app, weather and button icons), and may we publish it? This is recorded nowhere. **It must be answered before a store release** | (a) own work or a licensed source, recorded in the repo; (b) unknown, so replace the art | balmonderb answers and we record the source and license |
| Q4 | Should good rows in the list show a check mark? The design has it, the preview does not | (a) yes; (b) only warnings get a symbol | (a), as in the design |
| Q5 | Should the banner time include the weekday when it is not the departure day? The design shows only the time | (a) yes; (b) time only | (a). "00:02" alone is unclear on an overnight trip |
| Q6 | What if the widgets cannot show the drawn icons? Nobody has checked this yet | (a) keep emoji there; (b) delay the theme until it works | (a) |
| Q7 | Lamp help line: in tr, en, fr and hi it promises a *drier* time, but the app looks for fewer warnings of any kind (wind, fog, snow, rain) | (a) "better weather" in all 6 languages; (b) keep "drier" | (a). It is accurate, and es and zh already say it |
| Q8 | Who checks the new es, fr, hi and zh texts? (KI-7 is still open) | (a) a native speaker before release; (b) accept machine translation for now | (b) for this task, (a) before a store release |
| Q9 | Should the iPhone icon also get dark and tinted versions? | (a) later; (b) now | (a). It is not in the design |

**Risks**
- **Android is untested.** Check first on the emulator: map labels (images inside map markers may appear late or blank), the Google logo above the list, shadows, and the splash logo (Android 12 and later crops it to a circle).
- **The map may stay light in dark mode on Android.** That is acceptable, but the labels must stay readable on it.
- **Caution and danger look similar in light mode** (dark orange and red of almost equal brightness), so the triangle and octagon must be clear even at map-label size.
- **Longer languages** may not fit the three boxes or the lamp label. Check es, fr and hi.
- **Merge conflicts** are likely if implementation starts before PR #11 is merged.

## Knowledge updates proposed
- `decisions.md`: theme B and app icon 2, severity always color plus symbol, language codes instead of flags (replaces the UX spec on this point). Add after G1.
- `known-issues.md`: extend KI-2 (the UX spec still shows flags and emoji buttons). Add the icon license question if it is still open at release.
- `testing.md`: the contrast test, and the rule that a new color pair must be added to it.
- `architecture.md`: the emoji (shared text) and drawn icon (screens) split, and the new shared components.

## Handoff notes
For the manager:
- Ask both stakeholders Q1 and Q2, and send Baran the five images. They do not have the preview branch.
- Record the answers in task.md. Implementation waits for PR #11.

For the architect:
- `src/constants/theme.ts` imports `react-native` and `global.css`, so `node --test` cannot load it. The color values must be importable without them for AC-1, AC-2 and AC-21.
- Code outside the widget function's body is not carried into the widget, so its colors are written there a second time. AC-3 guards against the two copies drifting apart.
- Find out early whether `expo-widgets` can show bundled images (Q6).
- Banner logic (severity, time, weekday) belongs in `src/lib/` so that AC-15 and AC-16 can be automated.
