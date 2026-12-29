# Requirements — 2026-12-27-sunset-theme
- Agent: requirements-analyst · Stage: 2 Requirements · Status: complete
- Inputs read: task.md, the five images in `reference/`, AGENTS.md, README.md, docs/sdlc/workflow.md, docs/knowledge/{decisions,known-issues,architecture,testing}.md, docs/HavaTakip-PRD.docx, docs/HavaTakip-UX-Flow-Spec.docx, app.json, `src/` screens, components, widgets and strings on `main`; the preview branch `preview/sunset-theme` (8c097bd) as evidence only; the PR #10 requirements (scope only); PR #11 at `1a832f9` (`decisions.md` D-012, `src/hooks/`, `src/components/`, `src/app/_layout.tsx`); for the second revision, Baran's review of `8e179ad` and the source of expo-widgets 58.0.33 and react-native-maps 1.29.11
- Inputs for the sixth revision: `main` at `67e5089` (PR #10, #14 and #15 merged), PR #16 (`origin/feature/three-languages`), `origin/feature/privacy-policy-pages` at `1efd8cb`, design.md
- Date: 2026-12-27, revised four times on 2026-12-28, twice on 2026-12-29

## Revision 2026-12-29
**Sixth revision: the approved document now matches today's code and decisions.** No new scope. Only row 3 needs an answer (Q13): balmonderb said yes, Baran is asked.

| # | What changed | Reason | Your approval? |
| --- | --- | --- | --- |
| 1 | 3 languages (tr, en, es) instead of 6: Scope, FR-8, FR-17, AC-10, AC-11, AC-18, AC-28, Q7, Q8 | D-013, agreed by both on PR #12. PR #16 implements it and is still open | No |
| 2 | "Today's texts" are those on `67e5089`, not `4337b86`: AC-10, AC-28, AC-35 | PR #14 changed texts in the summary, the shared text, the widgets and the guide | No |
| 3 | Points with an incomplete forecast are covered: FR-3, FR-4, FR-20, AC-8, AC-9, AC-10, AC-28 | New state from PR #14. On the map only the border color would show it | **Yes, for the sign on the map: Q13.** The rest is today's behavior |
| 4 | The forecast notice and the "Bölge" mark stay: FR-18, FR-19, AC-29, AC-34 | New in PR #14; the pictures don't show them | No |
| 5 | The guide keeps its safety sentences and its scrolling: FR-13, NFR-2, AC-19 | New in PR #14 | No |
| 6 | The widgets' built-in empty state gets the theme too: FR-14, new AC-40 | New in PR #14 | No |
| 7 | AC-25 names two more places in the tests that may be adapted | `tests/pre-release.test.ts` finds a guide step by its emoji and lists the widget functions it knows. What the tests check stays the same | No |
| 8 | Large text: KI-15 is fixed. New parts must follow the text size on iPhone too, and map labels must stay on their points. From KI-13, only words that wrap in the middle are excluded: NFR-2, AC-24 | PR #15 (D-012). KI-13 now also names a cut-off "?" button and a shortened lamp label on iPhone, which AC-24 already forbids | No |
| 9 | A redraw never writes a trip. The update check starts from a version that has the widget note: FR-22, AC-36, new AC-40, Dependencies | The privacy work empties a widget once if that note is missing (approved in the PR #10 design) | No |
| 10 | Line numbers, dependencies, risks and notes updated | Outdated | No |

## Changed earlier on 2026-12-29
**Fifth revision, after Baran's review of `94efd28`.** All three points are included:
- the text size bug on iPhone (KI-15) is a dependency of AC-24;
- the language menu keeps the screen reader fix from PR #13 (FR-8, AC-11);
- what this task shares with PR #10 is listed under Dependencies, and FR-22 never brings back a cleared trip.

Also: the language menu must fit the largest text sizes (KI-17, AC-11), and outdated sentences about Q1, Q2 and PR #11 are corrected.

## Changed on 2026-12-28

**Q3 answered:** balmonderb made the icon art and the concept picture for the app icon with ChatGPT, and OpenAI's terms allow our use.

**Fourth revision, after Baran's answers.** Baran answered yes to Q1 and Q2. A picked place keeps its sign: the field border changes to the main color (Q12, FR-19, AC-34, color table). In Q6, a sentence saying that Baran agreed is removed: it was not Baran's answer.

**Third revision: new app icon.** balmonderb replaced the sunset road icon ("gün batımı yolu", called "icon 2" before) with ["Ufuktaki yol"](reference/app-icon.jpg): a straight road to the horizon, a cloud and a sun, in the theme colors. Changed: Q1, Q3, FR-15, AC-22, AC-38. The weather and button icons stay the same.

**Second revision, after Baran's review.** Every point was checked against the code, the library source or the images.

| Baran's point | What changed |
| --- | --- |
| 1 Widget dates | Both dates stay (balmonderb decided). New FR-21, AC-35 |
| 2 Android widget and dark mode | New FR-22, AC-36 and question Q10. After an app update the iPhone widget has the same problem, so it is included |
| 3 TalkBack on the map | FR-4 and AC-9: list rows on both platforms, map labels on iPhone. Android map labels are a design-stage check |
| 4 Icon and splash test | AC-21 now fails on today's blue app |
| 5 Weather icon test | AC-6 now checks that each icon is the right one |
| 6 "Same as before" tests | AC-10 and AC-28 compare with full texts saved from `4337b86` |
| 7 Colors | New [color table](#color-table). AC-1 and AC-2 fail if a color is not checked |
| Smaller points | New FR-19 (Plan screen), FR-20 (states without a picture), AC-33, AC-34 and AC-37 to AC-39. Changed: FR-3, FR-9, FR-10, FR-14, FR-15, AC-4, AC-5, AC-8, AC-11, AC-12, AC-18, AC-23, AC-25, AC-26, AC-27, AC-32, Impact, Conflicts |
| Questions | Q3 must be answered before PR #12 is merged (answered 2026-12-28). Q6 is answered. Q10, Q11 and Q12 are new and do not block approval |

**First revision, after balmonderb's answers**
- The warning banner on the result screen is removed; the plain text summary stays (FR-18, AC-28, AC-29). FR-11, AC-15, AC-16 and Q5 are removed.
- balmonderb accepted the language codes, the round lamp button and the three result boxes.
- The icon art was made with an AI tool (Q3).
- NFR-2, NFR-8, AC-24, AC-30 and AC-31 match PR #11. The "arrive by" note (FR-10, AC-32) and the guide pictures (FR-6, AC-19) were added.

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
- The weather summary on the result screen (for example "3 noktada dikkat gerektiren hava") stays plain text.
- Both widgets still show the departure day and time, and the day and time of the forecast. Their weather icons stay emoji.
- Routes, forecasts, warning thresholds, stored data and the services the app calls.
- The shared text (WhatsApp and others) keeps its emoji.
- Light or dark mode still follows the phone. There is no theme switch in the app.

**What you decided (G1)**
- **Q1:** Both accept theme B and the new app icon "Ufuktaki yol". balmonderb chose the theme on 2026-12-27 and this icon on 2026-12-28; Baran said yes on 2026-12-28.
- **Q2:** Both accept the three behavior changes above, without the banner (both on 2026-12-28).

**Also answered**
- **Q3:** The icon art and the concept picture for the app icon were made with ChatGPT (balmonderb, 2026-12-28). Its terms allow us to publish and use them.

**Still open:** Q13 (the sign for an incomplete forecast on the map) is new. Q4 and Q7 to Q11 have no separate answer; the design you both approved builds their recommendations. None of them blocks the start of the code. If you don't answer one, we build its recommendation.

**What has been checked so far:** a preview, on the iPhone 18 Pro simulator only, in light and dark. Not checked: Android, web, a real iPhone, large text, VoiceOver, TalkBack.

**Pictures:** [new app icon](reference/app-icon.jpg), [all screens](reference/design-screens.jpg), [colors, icons, widgets](reference/design-colors-icons.jpg), preview [light 1](reference/preview-light-1.jpg), [light 2](reference/preview-light-2.jpg), [dark](reference/preview-dark.jpg).

**The pictures are wrong in these places. This document wins:**

| In the pictures | What we build |
| --- | --- |
| Colored warning banner with a time on the result screen | Plain text summary (FR-18) |
| The start and destination fields without borders | Each field has a border, which also shows a picked place (FR-19) |
| Widgets without the departure line; the small one shows only "Tahmin: 17:16" | Both dates, as today (FR-21) |
| The old sunset road icon: app icon, opening screen and header | "Ufuktaki yol", as in [app-icon.jpg](reference/app-icon.jpg) (FR-15) |
| Drawn weather icons in the widgets | Emoji, as today (FR-14, Q6) |
| Widget rows show severity by color only | Color and a symbol (FR-14) |
| The warning label on the design's map has no triangle | Triangle or octagon (FR-3) |
| "Geçmişi temizle" and "Gizlilik politikası" | They belong to the privacy task, not to this one |
| No forecast notice under the summary | Today's notice stays (FR-18) |
| No "Bölge" mark in the search results | Today's mark stays (FR-19) |
| Lamp help line "Kuru çıkış saatini önerir" | "Better weather" instead of "dry" (Q7) |

## Outcome
Drivers check HavaTakip quickly, often in poor light, to see where the weather on their route is bad. The app needs one finished look that is readable in light and dark mode, and warnings that work for people who don't see the colors well or use a screen reader. It also needs an icon and opening screen ready for the stores.

## Current behavior
- **Colors:** blue accent on white or black (`src/constants/theme.ts`). The four severity colors are the same in both modes.
- **Caution orange `#E08A00` is hard to see in light mode:** its contrast is 2.7:1 on white and 2.1:1 on a selected row. The usual minimum is 4.5:1 for text and 3:1 for symbols.
- **Severity is shown by color alone** in the list (left border), on map labels (border) and in widget rows (`src/app/result.tsx`, `src/components/route-map.tsx`, `src/widgets/`). Screen readers get the weather but not the severity.
- **Incomplete forecast (since PR #14):** if the rain, snow or gust value is missing and the known values show no problem, the point is not "good" but "unknown". It keeps its normal weather icon and temperature. The list adds "veri eksik"; on the map only the gray border shows it (`src/lib/weather.ts:87-120`, `src/components/route-map.tsx:66-84`).
- **Icons are emoji or characters:** weather (`describe` in `src/lib/weather.ts`), 💡, 💬, `‹`, `✓`, `✕`.
- **Header:** flag, language code and ▾. The menu shows flags too (`src/components/app-header.tsx`). PR #16 leaves 3 languages and fixes the menu at very large text sizes.
- **Plan screen:** search results are one line each, under the field being searched. A province or state has the extra line "Bölge". The border of a field changes color when a place is picked (`src/components/place-input.tsx:67,82-99`).
- **Lamp button:** always shows its label (`src/components/suggest-button.tsx`).
- **Result screen:** times, distance and duration share one line of text. A trip planned by arrival time also shows a note (latest departure, or that it is too late). The weather summary is plain bold text, and a small gray notice below it says that forecasts can be wrong (`src/app/result.tsx:125-140`).
- **Widgets:** they show the departure day and time, and the day and time of the forecast (`src/lib/widget-data.ts:52,61`). The app updates them only when a result opens (`src/app/result.tsx:66-68`, `src/widgets/update.ts`). Before the first trip they show a built-in empty state.
- **App icon and splash:** blue `#1769C2`, the same splash in both modes (`app.json`, `src/components/opening-screen.tsx`).

## Scope
**In scope**
- All screens and overlays: Plan, Result (with its loading, error and "incomplete" states), language menu, guide, feedback, suggestion card, opening screen.
- iOS and Android widgets; the web version, including its map.
- App icon, Android adaptive icon, splash and favicon.
- New and changed texts in all 3 languages: Turkish, English and Spanish (D-013).

**Out of scope**
- "Clear history", its dialog, the privacy policy link and the line about place searches (privacy task; see Dependencies).
- Known issues of the guide, titles and widget that the theme does not cause: KI-18, KI-20, KI-22, KI-23.
- A theme switch in the app, or other themes.
- Changes to the shared text, the warning rules, routing or stored data.
- The warning banner on the result screen (rejected by balmonderb, 2026-12-28).
- Custom map colors. The map keeps the provider's own look.
- Separate dark or tinted iPhone home-screen icons.
- New dependencies, including `react-native-svg`.

## Functional requirements
The design images are the reference for layout and color. Where they differ from this document, this document wins; the known differences are listed in the summary. Where the design and the preview differ, the design wins. Sample texts in the images are not requests to reword existing texts.

**Colors and mode**
- **FR-1** Every screen and overlay in scope uses the theme B colors from the [color table](#color-table). No old blue accent or old severity color remains.
- **FR-2** Light or dark follows the system setting, also when it changes while the app is open.
- **FR-20** States without a picture keep today's layout and texts, with the theme colors and drawn icons where today's app shows an emoji or symbol. These are: loading, error and "incomplete" on the result screen, the missing-map message, rows with danger, without a forecast or with an incomplete one, the other states of the suggestion card, the time planner's messages, and "searching" and "no results".

**Warnings**
- **FR-3** Severity is never shown by color alone:

  | Severity | Symbol | List row | Map label |
  | --- | --- | --- | --- |
  | Good | check mark | yes (Q4) | color only; no symbol means no warning |
  | Caution | triangle | yes | yes |
  | Danger | octagon | yes | yes |
  | No forecast | question-mark weather icon | with the text "No forecast" | yes |
  | Incomplete forecast | normal weather icon, no check mark | with today's text "veri eksik" | `?` after the temperature (Q13) |

  A caution or danger point with incomplete data keeps its triangle or octagon, and its row still says "veri eksik".

  The route line on the map may use color only, because the labels and the list repeat the information. This applies to the web map too. The weather summary names the severity in words (FR-18).

  When map labels overlap, a caution or danger label is never covered by a less severe one. The order from bottom to top is good, no or incomplete forecast, caution, danger. The label the user has selected stays on top, as today.
- **FR-4** Screen readers say the severity ("caution", "danger") together with the weather:
  - for list rows, with VoiceOver and TalkBack;
  - for map labels, with VoiceOver.

  For a point with an incomplete forecast they say "veri eksik" in the same places.

  Map labels with TalkBack are checked in the design stage, because the map library does not pass our label to the Google marker. The list gives the same information.

**Icons**
- **FR-5** On the screens, 19 drawn weather icons replace the weather emoji, each in a light and a dark version. Clear, mostly clear and partly cloudy have night versions. This covers the list, the map labels (phone and web) and the guide.
- **FR-6** Drawn icons replace the emoji and characters used as button symbols (💡, 💬, `‹`, `▾`, `✓`, `✕`) and the emoji picture of each guide step. `?`, `−` and `+` are ordinary characters and may stay.
- **FR-7** The shared text stays exactly as it is today, emoji included.

**Header and lamp button**
- **FR-8** The header button and the language menu show language codes instead of flags. The menu still shows each language's own name and marks the current one. It keeps the structure from PR #13 (the menu beside the pressable backdrop, not inside it) and the large-text fix from PR #16 (KI-17): the box grows with the names, never wider than the screen, and each name stays on one line inside it.
- **FR-9** The lamp button is a round button showing only the lamp. A tap does what it does today. The button also shows its label and a help line **exactly while the card above it is open**. Screen readers always hear the label. In detail:

  | Situation | Card | Button |
  | --- | --- | --- |
  | Tapped, no places picked | "Choose a start and a destination first" | label and help line |
  | Searching; better time found; no better time (by departure or by arrival); error; suggested time has passed | today's text for that case | label and help line |
  | Card closed with ✕ | closed | round |
  | "Bu saati kullan" tapped | closed, the time is filled in | round |
  | Suggested time has passed when it is tapped | stays open with today's message | label and help line |
  | Anything in the form changes | closed, as today | round |

**Plan screen**
- **FR-19** The Plan screen follows the design:
  - **Search results** are in their own card below the form card, one row per place with two lines: the first part of the name, and the rest of it. A name with only one part has one line. A province or state keeps today's "Bölge" mark as text in its row, and screen readers read it. Picking a row fills in the full name, as today. See Q11 for searches in both fields.
  - **Picked places:** the field border changes to the main color, as it changes to the accent color today. There is no check mark (Q12).
  - **The form error** is shown in a soft red box with the octagon symbol. The octagon is used for errors only here; everywhere else it means dangerous weather. Screen readers still announce the error as an alert.

**Result screen**
- **FR-10** Under the title: the departure day and time, then three boxes with duration, distance and arrival. If arrival is on another day, its box includes the weekday. For a trip planned by arrival time, today's note (latest departure, or too late) stays below the boxes with today's text. The "too late" version keeps the error color, and screen readers still announce it as an alert.
- **FR-11** Removed 2026-12-28 (balmonderb rejected the banner).
- **FR-12** The list overlaps the bottom of the map with rounded corners. "Maps/Legal" (iOS), the Google logo (Android) and "© OpenStreetMap" (web) stay fully visible.
- **FR-18** The weather summary stays as it is today: the same plain text with the same content, in the theme's normal text color. It has no colored background, no severity color, no symbol and no time of the first worst point. The forecast notice below it ("Tahminler yanılabilir…") stays with today's text, always visible, in the secondary text color.

**Guide**
- **FR-13** The guide's texts match the new look. The "Read the forecast" step explains the symbols as well as the colors. That step keeps its safety sentences (ice, accidents and closed roads are not known; not for use while driving). The lamp and feedback steps no longer use 💡 and 💬 in their text.

**Widgets**
- **FR-14** Both widgets use the theme colors in light and dark; the background is the card color. Caution and danger rows carry a text symbol as well as a color, wherever the widget shows severity per row. Weather icons stay emoji (Q6). The built-in empty state, also before the app is first opened, keeps today's text and gets the theme colors.
- **FR-21** The content of both widgets stays as it is today, in every size, including both dates: the departure day and time under the title, and the day and time of the forecast at the bottom. The widget does not refresh its forecast itself, so without the day an old forecast would look current. Decided by balmonderb on 2026-12-28, as Baran suggested. This is today's behavior, so it is not part of Q2.
- **FR-22** A widget that is already on the home screen changes to the right colors at the latest when the app is next opened, also from the background. The user does not have to plan a trip. This applies after the update to the new theme (both platforms) and after the phone switches between light and dark (Android; the iPhone widget should follow the phone by itself). Only the look changes: the trip, the forecast and its date stay the same. An empty widget stays empty: a redraw only repeats what the widget holds. It never writes a trip, so it never brings back a trip that was cleared. With the privacy work, only `src/hooks/use-widget-trip.ts` may write a trip to the widget or empty it. See Q10.

**App icon and opening**
- **FR-15** The app icon is "Ufuktaki yol" in the theme colors, as in [app-icon.jpg](reference/app-icon.jpg). It is used on both platforms, in the header, on the splash and opening screen, and as the browser tab icon (favicon). Android gets background, foreground and single-color (themed icon) layers. The drawings are [app-icon.svg](reference/app-icon.svg) and the Android layers [background](reference/app-icon-android-background.svg), [foreground](reference/app-icon-android-foreground.svg) and [single color](reference/app-icon-android-monochrome.svg). Its ground (`#A450AE`) is lighter than the splash purple, so the icon stays visible there.
- **FR-16** The splash background is `#7A2F86` in light and `#1C1226` in dark mode. The app's own opening screen uses the same colors, so there is no color jump.

**Texts**
- **FR-17** Every new or changed text exists in tr, en and es: departure line, three box titles, lamp help line, spoken severity, guide steps.

### Color table
Source: **D** = written or drawn in the design images. **P** = read from the preview's color file (`src/constants/theme.ts`). **Proposal** = the design gives no value for this use; the preview's color is proposed. "Lowest contrast" is the calculated value on the worst background listed.

| Color | Light | Dark | Used on | Lowest contrast light / dark | Source |
| --- | --- | --- | --- | --- | --- |
| Screen | `#FCF4EF` | `#1C1226` | background | – | D |
| Card, map label, widget background | `#FFFFFF` | `#2B1D38` | background | – | D |
| Selected row, round buttons, options not chosen | `#F4E3E0` | `#3A2B49` | background | – | D for the menu and buttons, value from P. **Proposal** for the selected list row |
| Text | `#33204F` | `#FFFFFF` | screen, card, selected | 11.58 / 12.95 | D |
| Secondary text | `#6B5A78` | `#B9AFC4` | screen, card, selected | 5.03 / 6.16 | D |
| Main color: buttons, links, border of a field with a picked place | `#7A2F86` | `#E3A6EC` | screen, card, selected | 6.56 / 6.74 | D |
| Text on main color | `#FFFFFF` | `#2A1233` | main color | 8.14 / 8.87 | P |
| Good, as a symbol or border | `#1F7A4A` | `#6FCF97` | card, selected | 4.29 / 6.81 | D |
| Good, as text | same | same | card only (widget) | 5.33 / 8.27 | D |
| Caution | `#A34A06` | `#FF9F5A` | card, selected | 4.78 / 6.39 | D |
| Danger and error | `#C62828` | `#FF8A80` | screen, card, selected | 4.53 / 5.67 | D |
| Error box | `#FCE4E4` | `#4A2230` | background of danger/error | 4.65 / 5.89 | D, value from P |
| Field border | `#8D7C99` | `#8F819C` | screen, card | 3.53 / 4.33 | **Proposal** (drawn, but its value cannot be read from the image) |
| No forecast: border, line, bar, widget text | `#6B5A78` | `#B9AFC4` | card, selected | 5.03 / 6.16 | **Proposal** (same as secondary text) |
| Lamp on its circle, closed | `#7A4B00` on `#FFF3D1` | `#FFCF70` on `#3A3120` | – | 6.70 / 8.79 | D, value from P |
| Lamp on its circle, open | `#33204F` on `#FFB84A` | same | – | 8.36 / 8.36 | D, lamp color from P |
| App name on the opening screen | `#FFFFFF` on `#7A2F86` | `#FFFFFF` on `#1C1226` | – | 8.14 / 18.04 | D |
| Divider (decorative) | `#EFE0DC` | `#43334F` | card | exempt | P |

- Light-mode green never appears as text on a selected row (4.29:1 is enough for a symbol, not for text).
- The highlight `#FFB84A` is only for the open lamp and the destination dot. It never means a warning.
- The preview's soft green and soft orange are not needed, because the banner is not built.

## Non-functional requirements
- **NFR-1 Contrast.** In both modes: text at least 4.5:1; symbols and borders that carry meaning at least 3:1. An automated test checks the color pairs the app uses, so a later color change cannot break this unnoticed. Decorative lines and disabled controls are exempt.
- **NFR-2 Large text.** At the largest system text size, no text is lost and every button stays reachable. The rules of D-012 (PR #11 and, for iPhone, PR #15) stay and also cover new parts:
  - text on screens uses `ThemedText`, which has `key={useTextSizeKey()}`; a plain `Text`, as in the map labels, needs the same key. This applies on Android and iPhone;
  - on iPhone the whole map marker also keeps the text size in its key, otherwise its label moves off its point when the text gets smaller;
  - `TextSizeProvider` stays around the app, outside the `Stack`;
  - the guide, feedback and language menu modals keep `key={scale}` (Android only) and `onShow={useModalStatusBar()}`. A new modal needs both;
  - the guide keeps its scrolling from PR #14: long text scrolls, while the top line, dots and buttons stay in place.

  Words that wrap in the middle at the largest size (KI-13: app name, list times) are a known issue, not part of this task. The other two points of KI-13 on iPhone, the cut-off "?" button and the shortened lamp label, are part of it, because this task rebuilds both.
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
| AC-1 | Given the light and dark colors, when the test computes contrast for every text pair in the color table (including severity-colored text, such as the widget status line), then each is at least 4.5:1; and the test fails if a theme color is in no pair of AC-1 or AC-2 and not on a short list of exempt colors with a reason | auto | NFR-1, FR-1 |
| AC-2 | Given the same colors, when the test checks severity symbols and field borders on the backgrounds they appear on, then each is at least 3:1 | auto | NFR-1 |
| AC-3 | Given `app.json` and all files in `src/`, when the test searches for the old colors (`#1769C2`, `#7DB7F5`, `#2E8B57`, `#E08A00`, `#D32F2F`, `#7A7F87`, `#3C87F7`, in upper or lower case), then none is found; and the widget colors equal the theme colors | auto | FR-1, FR-14 |
| AC-4 | Given each screen and overlay in scope, when opened in light and in dark, then it matches the design images, apart from the differences listed in this document; and each state in FR-20 has today's layout with the theme colors and drawn icons | phones, manual-web | FR-1, FR-6, FR-20 |
| AC-5 | Given the app is open, when the system switches between light and dark, then colors and weather icons change without a restart | phones, manual-web | FR-2 |
| AC-6 | Given any weather code from 0 to 99, day or night, or no forecast, when the icon is chosen, then it is the icon for the condition that `describe()` returns; over all these inputs each of the 19 icons is chosen at least once; and the light and dark files of each exist | auto | FR-5 |
| AC-7 | Given clear, mostly clear or partly cloudy weather, when the icon is chosen, then it is the night version at night and the day version by day | auto | FR-5 |
| AC-8 | Given a route with good, caution and danger points, a point without a forecast and one with an incomplete forecast (prepared data is allowed), when the result opens, then list and map show the FR-3 signs for all five, and can be read with the screen set to grayscale | phones, manual-web | FR-3 |
| AC-9 | Given that route, when a caution or danger list row gets focus with VoiceOver or TalkBack, or a caution or danger map label gets focus with VoiceOver, then weather and severity are spoken; for the point with an incomplete forecast, "veri eksik" is spoken in the same places | phones | FR-4 |
| AC-10 | Given expected full texts saved from commit `67e5089` in each of the 3 languages, when the shared text is built for the same trips, then every text is identical, character by character. The trips: good, caution, danger and missing points; points with an incomplete forecast; arrival on the next day; planned by arrival time, once on time and once too late | auto | FR-7 |
| AC-11 | Given the header, when the language menu opens and another language is picked, then codes and names show, no flag shows, and all texts change; when the menu opens again, then only the new language is marked. With VoiceOver and TalkBack, each language and "Kapat" is a separate element, and all 3 can be reached, also at the largest text size; there, all 3 rows are inside the menu box and each name is on one line | phones, manual-web | FR-8 |
| AC-12 | Given the Plan screen, when the lamp is tapped, then label, help line and result card appear; when the card is closed, then only the round lamp remains | phones, manual-web | FR-9 |
| AC-13 | Given a screen reader, when the untapped lamp gets focus, then its full label is spoken | phones | FR-9 |
| AC-14 | Given a trip arriving the same day, and one arriving the next day, when the box values are built, then the arrival has no weekday in the first case and has it in the second | auto | FR-10 |
| AC-15 | Removed 2026-12-28 (balmonderb rejected the banner) | – | – |
| AC-16 | Removed 2026-12-28 (balmonderb rejected the banner) | – | – |
| AC-17 | Given the result screen, when the map has loaded, then the provider's logo or legal text is fully visible above the list | phones, manual-web | FR-12 |
| AC-18 | Given all 3 languages, when the texts are checked, then every new key exists and is not empty, and no guide title or body contains 💡 or 💬 | auto | FR-13, FR-17 |
| AC-19 | Given the guide in each language, when all steps are read, then every step has a drawn picture instead of an emoji, and "Read the forecast" names the caution and danger symbols and still has its safety sentences | phones | FR-6, FR-13 |
| AC-20 | Given a planned trip whose next points include a caution and a danger point, when the Android widget and the medium iPhone widget are on the home screen, in light and in dark, then they use the theme colors, and the caution and danger entries each have a symbol; the small iPhone widget uses the theme colors and names the worst severity in its status line | phones | FR-14 |
| AC-21 | Given `app.json`, when the test reads it, then the splash color is `#7A2F86` in light and `#1C1226` in dark, and the opening screen uses the same two; the Android adaptive icon has a background, a foreground and a single-color image; all icon, splash and favicon files exist; and the app icon is 1024 × 1024 without transparency | auto | FR-15, FR-16 |
| AC-22 | Given a new native build, when installed, then the "Ufuktaki yol" icon shows on the home screen; on Android also as a round, square and themed icon, with nothing important cut off | phones | FR-15, NFR-7 |
| AC-23 | Given that build after a clean install, when the app starts in light and in dark, then the splash color is correct, the logo is not cut off, and there is no color jump. On iPhone this is checked on a real device: in a screen recording, the background of the splash and of the opening screen is measured, and both values are written in the test report | phones | FR-16 |
| AC-24 | Given the largest system text size, when each screen and modal is opened, and when the text size (on Android also the display size) changes while the app is open, once with each modal open, then all text takes the new size, no text is lost and every button is reachable, including "?" and the full lamp label; after going to the largest size and back, the map labels are still on their points. On iPhone the largest size is the largest accessibility size | phones | NFR-2 |
| AC-25 | Given the finished change, when lint, typecheck and all tests run, then they pass, the tests of PR #11, #14, #15 and #16 are unchanged apart from the places named here, and `package.json` has no new dependency. No existing test is removed or loosened, except in `tests/features.test.ts` the flag test ("dil listesinde her dilin bayragi var") if the flags are removed from the language list, and the step-icon line of the guide test ("rehber: her dilde ayni adimlar…") if the emoji are removed from the guide steps. In `tests/pre-release.test.ts` only two things may be adapted, and every check stays: how the "Read the forecast" step is found (today by its emoji 🟢), and the list of known widget functions (`WIDGET_GLOBALS`), if the widgets use a new one | auto | NFR-4, NFR-5 |
| AC-26 | Given airplane mode, when a trip is requested, then the error message and the retry button show in the theme colors, and the icons in the header still show | phones | NFR-5, FR-20 |
| AC-27 | Given each control on every screen, when its touch area is measured (style plus `hitSlop`), then it is at least 44 × 44 | phones | NFR-3 |
| AC-28 | Given expected texts saved from commit `67e5089`, when the summary is built in each of the 3 languages for an all-good trip, for a trip with danger, caution and missing points, and for one that also has incomplete points, then every text is identical | auto | FR-18 |
| AC-29 | Given an all-good trip and a trip with a caution or danger point, when the result opens in light and in dark, then the summary is plain text in the normal text color, with no colored background, symbol or time, and the forecast notice is visible below it | phones, manual-web | FR-18 |
| AC-30 | Given the light and then the dark theme, when Plan and Result are open, then the status bar icons are dark on the light theme and light on the dark theme; on Android they are light on the opening screen in both | phones | NFR-8 |
| AC-31 | Given Android 12, 13 or 14 in the light theme, when the guide, the feedback window and the language menu are opened one after another, then the status bar icons are dark and readable in each and after closing it; when the system switches to dark while one is open, then they become light | manual-android | NFR-8, NFR-2 |
| AC-32 | Given a trip planned by arrival time, once reachable and once too late, when the result opens, then the note shows below the boxes with today's text; only when too late, it has the error color and is an alert for screen readers | phones | FR-10 |
| AC-33 | Given map labels of every severity, when their drawing order is computed, then it is good, no or incomplete forecast, caution, danger, and a selected label is on top (auto). Given a route where a good and a warning label overlap, when the map opens, then the warning label and its symbol are fully visible (phones, manual-web) | auto, phones, manual-web | FR-3 |
| AC-34 | Given the Plan screen, when a place is searched, then the results show in their own card with two lines, and a province or state also has the "Bölge" mark; when one is picked, then the field has the full name, its border has the main color and there is no check mark; when the text is changed again, then the border goes back to the normal field border; when "Hemen yola çık" is tapped without two picked places, then the error shows in the soft red box with the octagon and is announced as an alert | phones, manual-web | FR-19 |
| AC-35 | Given a planned trip, when the widget data is built in each language, then it has the departure day and time and the day and time of the forecast, and equals the data saved from commit `67e5089` (auto). Given the small and medium iPhone widget and the Android widget, when they are on the home screen, then both dates are visible (phones) | auto, phones | FR-21 |
| AC-36 | Given a widget with a planned trip on the home screen, when the app is updated from the blue version and opened, then the widget has the theme colors without planning a trip; on Android also when the phone switches between light and dark and the app is then opened. In each case the trip, the forecast and its date are unchanged. On iPhone the widget follows a light/dark switch without opening the app. If the privacy work is in the new version, the blue version must have it too: without the note `widget-trip`, the app empties the widget once, which is intended | phones | FR-22 |
| AC-37 | Given the finished change, when `npx expo export --platform web` runs, then it ends without an error (command, recorded in the test report); and in a browser a trip can be planned and its result, list and map open | manual-web | NFR-4 |
| AC-38 | Given the web version, when it is open in a browser, then the tab shows the "Ufuktaki yol" icon | manual-web | FR-15 |
| AC-39 | Given each situation in the FR-9 table, when it happens, then card and button are as the table says | phones, manual-web | FR-9 |
| AC-40 | Given a widget without a trip (none planned yet, or cleared with "Clear history"), when the app is updated from the blue version and opened, and on Android when light/dark is switched and the app is then opened, then the widget still shows today's empty text, in the theme colors. The cleared case is checked by whichever task lands second | phones | FR-14, FR-22 |

NFR-6 has no device check: code review (G6) confirms that no request or storage key was added.

## Impact
| Area | Files / items | Change expected |
| --- | --- | --- |
| Colors | `src/constants/theme.ts` | New light and dark colors; `SeverityColors` replaced by per-mode colors |
| Screens | `src/app/index.tsx`, `src/app/result.tsx` | Cards, boxes, list, overlap; the summary only gets the new text color |
| Share target | `src/app/handle-share.tsx:30` | Its loading spinner has no color today; it gets the theme color. The spinners in `result.tsx:80`, `suggest-button.tsx:101` and `trip-planner.tsx:272` too |
| Components | all visual files in `src/components/`, including both map files and `place-input.tsx` | Restyle; new shared icon and card parts; search results card |
| Logic | `src/lib/weather.ts`, `src/lib/trip-text.ts`, `src/lib/markers.ts` | Icon choice, box values, order of the map labels. `summarize`, `tripTimes` and `arrivalNote` also build the shared text, so their output stays the same (FR-7) |
| Texts | `src/lib/strings.ts`, `src/lib/locales/*.ts` | New keys and changed guide steps, in 3 languages (after PR #16 only `es.ts` is left in `locales/`) |
| Widgets | `src/widgets/trip-widget.{ios,android}.tsx` | Colors, row symbol. The relative import of `widget-data` and the empty state inside the function stay (PR #14) |
| Widget refresh | `src/widgets/update.ts`, `update.web.ts`, and the place that calls it when the app opens | Redraw without a new trip (FR-22). The privacy branch changes both files and adds `src/hooks/use-widget-trip.ts` |
| Native config | `app.json`, `assets/images/` | Icon, adaptive icon, splash, favicon. About 1.1 MB more image files (0.28 → 1.39 MB in the preview) |
| Logo source | `assets/logo/pin.svg` | Source of the old blue icon. Replaced by the source of the new icon |
| Tests | `tests/features.test.ts`, `tests/pre-release.test.ts` | They require a flag for every language and the same step icon in every language, find a guide step by its emoji and list the widget functions. They change only in the cases named in AC-25 |
| README | "Dil", "Daha iyi kalkış önerisi", "Geri bildirim", "Widget", "Logo" | Describe the new header, lamp, feedback icon and icon source files |
| Storage, services, permissions | – | No change |

**Dependencies**
- **PR #16** (`feature/three-languages`, open on 2026-12-29) must be merged, and `main` merged into this branch, before the first code task. It removes fr, hi and zh and fixes the language menu. Its Android check of the menu (KI-17) is still open; AC-11 checks the restyled menu again.
- **Merged and already in this branch:** PR #11, PR #13 (language menu for screen readers), PR #14 (pre-release fixes), PR #15 (text size on iPhone; it fixed KI-15) and the first part of PR #10.
- **Rest of the privacy task** (`feature/privacy-policy-pages`). On 2026-12-29 the branch has the logic only: `use-widget-trip.ts`, clearing of the recent trips and the changed `update.ts`. The "Clear history" button, its dialog, the privacy link and the line about place searches are planned, not built. Whichever task lands second:
  - styles these four parts, and the privacy task's error messages, with this theme;
  - gives the dialog the modal rules of NFR-2;
  - adds the colors of the "Clear" button to the contrast test. Error color as text passes. If the button is filled, its text uses "Text on main color" (5.62:1 light, 7.46:1 dark); white on the dark error color has only 2.28:1;
  - makes sure that a widget redraw never writes a trip (FR-22, AC-40). Both tasks change `src/widgets/update.ts`.
- **New development builds** are needed on both machines to check the icon, splash and widgets.

## Conflicts with existing decisions or docs
- **Flags (settled by Q2).** The UX spec asks for a language button and menu with flags. The design uses codes. Options: (a) codes only; (b) keep the flags. Recommendation: (a). A flag stands for a country, not a language, and it is another emoji that looks different on each phone. Both accepted (a) on 2026-12-28.
- **💡 and 💬 on the round buttons (settled by Q1).** The UX spec asks for these emoji. Theme B draws the lamp and the speech bubble instead (FR-6, FR-13). Options: (a) drawn icons; (b) keep the emoji. Recommendation: (a). Both accepted this with theme B on 2026-12-28. The round floating shape itself matches the UX spec.
- **Warning banner: the design images disagree with this document.** balmonderb rejected the banner on 2026-12-28, so this document wins (FR-18). Baran agreed in Q2.
- **Widget dates: the design images disagree with this document.** Decided: both dates stay (FR-21).
- **Languages.** The PRD and the UX spec list 7 languages. D-013 (3 languages) wins. It is in PR #16; until that is merged, `decisions.md` on `main` still has D-005.
- **`decisions.md`: no other conflict.** D-012 sets rules for text and modals; NFR-2 follows them. This theme becomes a new decision in the documentation stage.

## Recommended track
L — it changes `app.json`, needs a new native build and restyles every screen.

## Assumptions
- The color values are in the color table. The main colors are written in the design image; the others come from the preview's color file. Contrast was calculated, not measured on a screen. The lowest text value is 4.53:1.
- "Today's" texts are those on `67e5089`. PR #14 changed texts after `4337b86`. PR #16 does not change any Turkish, English or Spanish text.
- The preview is evidence that the look is possible, not finished work. It does not yet meet these requirements:
  - it shows the rejected warning banner;
  - it has no contrast test;
  - on the map, a good label covers the triangle of a caution label;
  - search results are inside the form with one line, and picked places have a check mark;
  - good rows have no check mark;
  - the web map still uses emoji, has no warning symbols, and its attribution is probably covered by the list (read from the code, not tried);
  - severity is not spoken;
  - widget rows show severity by color only, and widgets are redrawn only when a result opens;
  - the guide still says 💡, 💬 and "orange means caution".
- The good, caution and danger rules (`severityOf`) stay as they are.

## Risks and open questions

**Blocked G1, now answered**

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Theme B with drawn icons instead of 💡 and 💬, and the app icon "Ufuktaki yol"? | Yes: balmonderb (theme 2026-12-27, icon 2026-12-28) and Baran (2026-12-28) |
| Q2 | Language codes, round lamp and three boxes, without the warning banner? | Yes: balmonderb and Baran (2026-12-28). One drawback: before the first tap, a new user sees only a lamp. The guide explains it |

**Blocked the merge of PR #12, now answered**

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| Q3 | **Answered 2026-12-28.** Who made the icon art, and may we publish it? balmonderb made the weather and button icons, the old app icon and the concept picture for the new one with ChatGPT. The new icon was redrawn from that picture as SVG with Claude Code | – | We may publish the art and use it in the app. [OpenAI's Terms of Use](https://openai.com/policies/row-terms-of-use/) (effective 2026-01-01, read 2026-12-28) say that the user owns the output, and we found no ban on commercial use and no difference between free and paid plans. Two limits: other users may get similar images, so the art may not be unique; and we must not say that a person drew it. This is our reading, not legal advice |

**Not blocking** (without an answer, the recommendation is built)

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| Q4 | Should good rows in the list show a check mark? The design has it, the preview does not | (a) yes; (b) only warnings get a symbol | (a), as in the design |
| Q5 | Removed 2026-12-28 (balmonderb rejected the banner) | – | – |
| Q6 | **Answered 2026-12-28 from the library source.** Can the widgets show the drawn icons? Not directly: an image inside the app gives an error in a widget. Each file would first have to be copied to a special folder on the phone | – | Emoji stay in the widgets, as today (FR-14). Tell us if you want something else |
| Q7 | The lamp help line is a **new text**: it is in the design and the preview, not in today's app. In tr and en the preview promises a *drier* time, but the app looks for fewer warnings of any kind (wind, fog, snow, rain) | (a) "better weather" in all 3 languages; (b) keep "drier" | (a). It is accurate, and es already says it |
| Q8 | Who checks the new Spanish texts? (KI-7 is still open) | (a) a native speaker before release; (b) accept machine translation for now | (b) for this task, (a) before a store release |
| Q9 | Should the iPhone icon also get dark and tinted versions? | (a) later; (b) now | (a). It is not in the design |
| Q10 | When must a widget on the home screen get the new colors? The widget library redraws it only when the app asks. Today that is only when a result opens | (a) when the app is next opened; (b) only when the next result opens, as today; (c) at once, without opening the app, which would probably need our own native code | (a). Until then, an Android widget may stay light on a dark home screen, but it is still readable |
| Q11 | The design draws one card of search results, below both fields. But today "Başlangıç" and "Varış" can both have open results. Which ones does the card show? | (a) those of the field the user typed in last; (b) no separate card: results stay under their own field, as in today's app and the preview | (a), as in the design |
| Q12 | **Answered 2026-12-28.** How does a field show that a place was picked? The design has no sign for it; the preview has a green check mark | – | Baran asked to keep today's sign, and balmonderb agreed: the border changes to the main color (FR-19). No check mark, because in the list it means good weather |
| Q13 | **New, 2026-12-29.** Since PR #14 a point can have an incomplete forecast: weather and temperature are known, but rain, snow or gusts are not. How does its map label show this? Today only the gray border does, so it looks like good weather to someone who does not see the color | (a) `?` after the temperature; (b) the question-mark icon instead of the weather icon; (c) only the gray border, as today | (a). It needs no new art and keeps the known weather. (c) goes against FR-3. The list already says "veri eksik". **balmonderb: (a), 2026-12-29; Baran: open.** Widget rows stay as today, because there is little room (balmonderb agrees; Baran asked for this decision): "–" instead of a temperature when there is no forecast, no extra sign when it is incomplete. The widget's status line then says "Tahmin eksik", unless there is a warning. Answer needed before the map work, not before the first code |

**Risks**
- **Android is untested.** Check first on the emulator: map labels (images inside map markers may appear late or stay blank; likely cause in the architect notes), the Google logo above the list, shadows, and the splash logo (Android 12 and later crops it to a circle).
- **Map labels with VoiceOver are not confirmed.** The library source does not clearly show that our label reaches the marker on iPhone. If it does not, FR-4 comes back as a question.
- **Splash color jump** (task.md): the preview showed it on the simulator, but nobody measured it and the cause is unknown. AC-23 asks for measured values on a real iPhone.
- **The map may stay light in dark mode on Android.** That is acceptable, but the labels must stay readable on it.
- **Caution and danger look similar in light mode** (dark orange and red of almost equal brightness), so the triangle and octagon must be clear even at map-label size.
- **Two warning labels can still overlap each other** on the map. The border color of the lower one stays visible, and the list shows every point.
- **Longer languages** may not fit the three boxes or the lamp label. Check Spanish and Turkish.
- **iPhone status bar on the opening screen** (optional suggestion): PR #11 sets light icons there on Android only. Check on the iPhone whether dark icons are hard to see on the purple background in light mode.
- **Merge conflicts** are likely with the rest of the privacy task (`index.tsx`, `result.tsx`, `button.tsx`, `strings.ts`, `es.ts`, `update.ts`).

## Knowledge updates proposed
- `decisions.md`: theme B and the app icon "Ufuktaki yol", severity always color plus symbol, language codes instead of flags, drawn icons instead of 💡 and 💬 (both replace the UX spec on this point). Add in the documentation stage.
- `known-issues.md`: extend KI-2 (the UX spec still shows flags and emoji buttons).
- `testing.md`: the contrast test, and the rule that a new color must be added to it.
- `architecture.md`: the emoji (shared text, widgets) and drawn icon (screens) split, the new shared components, and when the widgets are redrawn.

## Handoff notes
For the manager:
- Q13: balmonderb answered (a) on 2026-12-29; record Baran's answer in task.md. Implementation waits for PR #16.
- task.md, "Overlap with PR #10", still describes the requirements stage of the privacy task.

For the architect:
- `src/constants/theme.ts` imports `react-native` and `global.css`, so `node --test` cannot load it. The color values must be importable without them for AC-1, AC-2 and AC-21.
- Code outside the widget function's body is not carried into the widget, so its colors are written there a second time. AC-3 guards against the two copies drifting apart.
- **Widget refresh (FR-22), expo-widgets 58.0.33.** Android reads the mode only while drawing (`WidgetsUtils.kt:11,55`), and `updatePeriodMillis` is `0` (`withAndroidWidgetFiles.ts:107`). On both platforms a stored layout wins over the one in the new build (`WidgetsLayoutRegistry.kt`, `WidgetsLayoutRegistry.swift:9-16`). It is stored again only when `trip-widget` is loaded, which `update.ts` does only when a result opens. `reload()` redraws with the stored trip.
- **Widget images (Q6):** `expo-widgets/bundle/react-native-stub.ts:19-22` throws for `require()` images.
- **Android map icons, react-native-maps 1.29.11.** The marker is a bitmap. It is redrawn only while a counter is above 0 (`MapMarker.java:341-352`), and an image that finishes loading does not raise the counter. This is the likely cause of late or blank icons; it was not tried on a device.
- **Map labels and screen readers (FR-4).** Android stores `accessibilityLabel` only as a tag (`MapMarkerManager.java:272-274`); the Google marker gets `title` and `snippet` (`MapMarker.java:609-610`). Setting `title` could be a way, but it may also open a bubble on tap, which would be a visible change: ask first. On iOS, `RNMapsMarkerView.mm` does not copy the label to the inner marker view. Try VoiceOver early.
- **Label order (FR-3):** `RANK` in `src/lib/markers.ts:3` already has this order. Today every label that is not selected has the same `zIndex` (`route-map.tsx:77`), and the web map works the same way.
- **Splash color jump:** also check whether today's blue build has it. That shows whether the theme causes it.
- **Expected texts (AC-10, AC-28)** must be saved from `67e5089` before any text code changes, in tr, en and es and with a fixed time zone. The current share test accepts any icon (`.+` in `tests/lib.test.ts:341`).
- The box values (duration, distance, arrival with weekday) belong in `src/lib/` so that AC-14 can be automated. `tripTimes` must keep its output, because the shared text uses it (AC-10).
- Drawn pictures are needed for all 7 guide steps (FR-6). The design images show only the first one.
- New text and modals follow the NFR-2 rules. Read D-012 in `decisions.md`.
- **Incomplete forecast:** `severityOf` returns `unknown` both for no forecast and for an incomplete one. `isIncomplete(weather)` together with `weather !== null` tells them apart.
- **Widget redraw and the privacy task:** `update.ts` on that branch says that only `use-widget-trip.ts` calls it, and that hook runs its steps in a queue. Decide where the redraw goes, so that it cannot run into a clear.
