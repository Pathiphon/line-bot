---
name: LINE Bot Panels
description: Public home page (/), operator (/admin) and customer (/login) panels for a LINE bot SaaS, built as a live match broadcast.
colors:
  ink-900: "#0e1a2b"
  ink-800: "#142338"
  ink-700: "#1b2a40"
  ink-600: "#2a3b53"
  ink-500: "#3b4d64"
  ink-400: "#5b6b81"
  rail-text: "#c9d3df"
  rail-muted: "#8193a8"
  ground: "#eef1f4"
  surface: "#ffffff"
  surface-sunk: "#f6f8fa"
  line: "#dde3ea"
  line-soft: "#edf0f4"
  value-zero: "#9aa6b5"
  live: "#16c172"
  live-ink: "#0b7a47"
  live-deep: "#04220f"
  live-tint: "#e3f7ee"
  live-tint-border: "#bfe9d4"
  live-hover: "#2fd486"
  chat-wall: "#a3bcdc"
  amber: "#ffb020"
  amber-ink: "#8a5a00"
  amber-deep: "#3a2600"
  amber-tint: "#fff4dd"
  amber-tint-border: "#f3dfb0"
  red: "#e5484d"
  red-ink: "#b4232a"
  red-tint: "#fdecec"
  red-tint-border: "#f6cfd0"
typography:
  auth-title:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
  page-title:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
  panel-title:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  body:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
  caption:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  num-stat:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 600
    lineHeight: 1.15
    fontFeature: "\"tnum\" 1"
  num-clock-header:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
  num-clock-chip:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
  num-plan-code:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.06em"
  num-cell:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    fontFeature: "\"tnum\" 1"
  home-display:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "clamp(38px, 4.2vw, 60px)"
    fontWeight: 600
    lineHeight: 1.24
    letterSpacing: "-0.01em"
  home-section:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "clamp(30px, 3.1vw, 44px)"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  home-moment-title:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "clamp(26px, 2.3vw, 32px)"
    fontWeight: 600
    lineHeight: 1.35
  home-lede:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.65
  home-body:
    fontFamily: "Anuphan, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.7
  num-home-clock:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "clamp(64px, 6.6vw, 96px)"
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  num-moment-hour:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "clamp(56px, 5.6vw, 84px)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  num-rail:
    fontFamily: "Kanit, Anuphan, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    fontFeature: "\"tnum\" 1"
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  pill: "99px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  3xl: "28px"
components:
  button-primary:
    backgroundColor: "{colors.ink-900}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.ink-600}"
  button-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-900}"
    rounded: "{rounded.md}"
    height: "40px"
  button-danger:
    backgroundColor: "{colors.red}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    height: "40px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.rail-text}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 12px"
  nav-item-hover:
    backgroundColor: "{colors.ink-800}"
    textColor: "{colors.surface}"
  nav-item-active:
    backgroundColor: "{colors.ink-700}"
    textColor: "{colors.surface}"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "16px 20px 20px"
  top-bar:
    backgroundColor: "{colors.surface}"
    height: "64px"
    padding: "0 28px"
  rail:
    backgroundColor: "{colors.ink-900}"
    textColor: "{colors.rail-text}"
    width: "232px"
  scorebug-plan:
    backgroundColor: "{colors.ink-900}"
    textColor: "{colors.surface}"
    typography: "{typography.num-plan-code}"
  scorebug-clock-live:
    backgroundColor: "{colors.live}"
    textColor: "{colors.live-deep}"
  scorebug-clock-amber:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.amber-deep}"
  scorebug-clock-red:
    backgroundColor: "{colors.red}"
    textColor: "{colors.surface}"
  scorebug-chip:
    rounded: "{rounded.sm}"
    height: "40px"
  scorebug-header:
    rounded: "{rounded.lg}"
    height: "72px"
  scorebug-row:
    rounded: "{rounded.sm}"
    height: "28px"
  tag:
    backgroundColor: "{colors.surface-sunk}"
    textColor: "{colors.ink-500}"
    rounded: "{rounded.pill}"
    height: "22px"
    padding: "0 8px"
  tag-live:
    backgroundColor: "{colors.live-tint}"
    textColor: "{colors.live-ink}"
  tag-amber:
    backgroundColor: "{colors.amber-tint}"
    textColor: "{colors.amber-ink}"
  tag-red:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.red-ink}"
  notice-amber:
    backgroundColor: "{colors.amber-tint}"
    textColor: "{colors.amber-ink}"
    padding: "10px 28px"
  notice-red:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.red-ink}"
    padding: "10px 28px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-900}"
    borderColor: "{colors.rail-muted}"
    rounded: "{rounded.md}"
    height: "40px"
  input-cap:
    backgroundColor: "{colors.surface-sunk}"
    textColor: "{colors.ink-900}"
    width: "40px"
  input-large:
    height: "44px"
  meter-track:
    backgroundColor: "{colors.line-soft}"
    height: "8px"
  meter-fill:
    backgroundColor: "{colors.ink-900}"
  home-button-go:
    backgroundColor: "{colors.live}"
    textColor: "{colors.live-deep}"
    rounded: "{rounded.lg}"
    height: "52px"
    padding: "0 24px"
  home-button-go-hover:
    backgroundColor: "{colors.live-hover}"
  home-button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    height: "52px"
    padding: "0 24px"
  home-button-sm:
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  home-nav:
    backgroundColor: "{colors.ink-900}"
    textColor: "{colors.rail-text}"
    height: "72px"
    padding: "0 64px"
  day-rail:
    backgroundColor: "{colors.ink-700}"
    textColor: "{colors.rail-muted}"
    width: "200px"
  day-rail-needle:
    backgroundColor: "{colors.live}"
    textColor: "{colors.live-deep}"
    typography: "{typography.num-rail}"
  day-strip:
    backgroundColor: "{colors.ink-900}"
    height: "44px"
  phone:
    backgroundColor: "{colors.ink-800}"
    width: "372px"
    padding: "11px"
  chat-screen:
    backgroundColor: "{colors.chat-wall}"
  chat-bubble-me:
    backgroundColor: "{colors.live-tint}"
    textColor: "{colors.ink-900}"
    padding: "7px 13px"
  chat-bubble-bot:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-900}"
    padding: "9px 13px"
  home-segmented:
    textColor: "{colors.rail-text}"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 16px"
  home-segmented-pressed:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-900}"
---

# Design System: LINE Bot Panels

## Overview

**Creative North Star: "Live Match Broadcast"**

Every customer account is a live match on air. The panels at `/admin` (operator) and `/login` (customer) share one shell and one world: a night-match navy rail beside a cool pitch-side ground, white working surfaces with hairline borders, and a broadcast scorebug that always shows plan, days left and limit usage. Numbers are the main voice of the screen and are always set in Kanit tabular figures; all UI text is Anuphan. Colour is functional: green means live and on time, amber and red appear only for limit pressure and expiry.

Density is that of an operating tool: 14px body, 40px controls, 20px gaps between panels, tables with tabular numerals. Surfaces are flat and separated by 1px lines, not shadows. State changes cut in one short step (120ms, two steps) instead of fading, like a broadcast graphic switching.

The public home page at `/` is the same world turned outward and into daylight: one day of the bot's life on a white page under a navy nav. A 24-hour rail with labelled moment stops and a scroll-linked green needle sits between the copy and a pinned phone whose LINE chat shows what the bot sends at that hour, using replicas of the real Flex bubbles. Below the day, sections alternate light grounds (white day, ground setup, live-tint plan, ground steps, live-tint close) and only the nav, the phone strip under it, the footer and the objects (phone, setup control bar, plan block) stay navy. The scale is larger and calmer than the panels (16 to 19px reading text, 52px actions, 120px section padding), but the palette, faces, radii, hairlines and flatness are the panels'.

The world is scoped. It applies while `/`, `/admin` or `/login` is mounted: `useLbWorld()` (`front_line-bot/src/ui/useLbWorld.js`) loads `front_line-bot/src/ui/tokens.css` and `front_line-bot/src/ui/panel.css` and sets `html.lb-world`, so antd portals inherit Anuphan/Kanit and the ground. Panel shell and auth roots carry `.lb-app`; the home page root carries `.hp` and sets the body to white through `html.lb-world:has(.hp)`. The `App.css` rules on `html:not(.lb-world)` that force Sarabun are legacy scoping: they still exist and still style any route that does not call `useLbWorld()`, but no surface in this system renders under them. The LINE Flex messages the bot sends are outside this system; nothing here may change Flex output, the webhook, or the data the Flex builders read. The home page's Flex replicas copy that output; they do not define it.

**Key Characteristics:**
- One scorebug anatomy (plan code, days clock, limit strip) at three sizes: top-bar chip, overview header, admin table row.
- One severity ramp for every limit and every clock; no other use of amber or red.
- Kanit tabular numerals for every count, date, price and clock; Anuphan for words.
- Navy rail, cool grey ground, white panels, 1px hairlines, 6/8/10px radii, no decorative shadow.
- Thai first, English mirror, plain words, CE dates ("14 ธ.ค. 2026").
- On `/`, time is the organising device: a 06:00-to-06:00 day rail, a live Kanit clock reading the visitor's own time, and a phone chat that cuts to each hour.

## Colors

A navy-and-cool-grey operating palette with one broadcast green and a two-step warning ramp held in reserve.

### Primary
- **Night-Match Navy** (ink-900): the rail, primary buttons, plan-code block of the scorebug, meter and clock fills, selected segmented items, page text. It is both the brand colour and the text colour; the panels have no separate "brand blue".
- **Navy steps** (ink-800, ink-700, ink-600): rail hover (800), rail active fill (700), rail borders and primary-button hover (600).

### Secondary
- **Broadcast Green** (live): the days clock while more than 7 days remain, today's tick on the match clock ruler and today's dot on the overview trend line, the active nav icon, focus rings and text selection. The logo (`front_line-bot/public/logo.svg`) is drawn in this same green. **Live Ink** (live-ink) is green as text (positive deltas, live tags, checked switches); **Live Deep** (live-deep) is text on a green fill; **Live Tint** (live-tint) plus its border backs live tags.

### Tertiary (state only)
- **Pressure Amber** (amber, amber-ink, amber-deep, amber-tint, amber-tint-border): 70 to 99% of a limit, or 7 days or fewer left. Fill for the clock and meter, ink for numbers, tint for notices and tags.
- **Final-Whistle Red** (red, red-ink, red-tint, red-tint-border): a limit at 100%, an expired plan, a disabled customer, destructive actions, sign-in errors.

### Neutral
- **Pitch-Side Ground** (ground): page background behind panels, and `body` background under `html.lb-world`.
- **Working Surface** (surface): panels, top bar, inputs, default buttons.
- **Sunk Surface** (surface-sunk): table headers, row hover, scorebug limit strip, selected plan option, current plan column, tags.
- **Hairline** (line) for panel and bar borders and the divider inside a field cap; **Rail Muted** (rail-muted) for field borders (3.1:1 on white); **Soft Hairline** (line-soft) for row dividers, meter and clock tracks.
- **Slate text** (ink-500 secondary, ink-400 muted/labels); **Zero Grey** (value-zero) for zero values in tables so non-zero numbers stand out.
- **Rail text** (rail-text) and **Rail muted** (rail-muted): text on navy (nav, group labels). On `/` they are only used inside navy chrome (nav links, footer, the setup control bar); light sections use ink-500 for reading text and ink-400 for secondary lines.
- **Chat Wall** (chat-wall): the LINE chat background inside the home page phone and chat frames, and behind the Flex replicas on the setup stage. Used nowhere else.

### On the public page
Sections take one of three light fields: white (day), ground (setup, steps), live-tint (plan, close). Navy is chrome and objects only: ink-900 for the nav, the phone strip and the footer, ink-800 for the phone frame, ink-900 for the setup control bar and the plan block. Text is ink-900 with ink-500/ink-400 secondary on light, white or rail-text on navy. Dividers on light are `line` (rail track, moment hairlines) or a 22% green hairline on live-tint; on navy they are ink-700.

**Live text** (`--live-text` #0d9a58, home only): broadcast green as large display text on light grounds, where #16c172 falls under 3:1. Used for the emphasised hero phrase, the active moment hour and the closing clock (all 56px and up). Smaller green text uses Live Ink.

### Named Rules
**The Severity Ramp Rule.** Every limit uses `limitTone(used, limit)` from `front_line-bot/src/ui/format.js` (the home page's demo scorebug included): under 70% neutral (navy/ink), 70 to 99% amber, 100% red, limit 0 means the feature is off (dashed track, "not in plan" copy). Every days clock uses `clockTone(daysLeft, expired)`: green above 7 days, amber at 7 or fewer, red when expired. Do not add thresholds or tones per screen.

**The Reserved Warning Rule.** Amber and red appear only for limit pressure, expiry, disabled accounts, errors and destructive actions. Never as decoration, category colour or chart series.

**The One Green Rule.** Broadcast green means live/active/on time. It is not a generic success or accent colour for buttons; primary actions in the panels are navy. The one exception is the public page's go action ("ติดต่อเรา" / "ติดต่อสอบถาม"), kept from the navy-field version for recognition: it is green with live-deep text in the nav, hero and close, and green on `/` otherwise marks only live time (the emphasised phrase in the hero headline, the active moment hour, the closing clock, the rail needle and active stop, the strip readout; the logo is drawn in this same green).

## Typography

**UI Font:** Anuphan (fallback "Noto Sans Thai", system-ui, sans-serif), weights 400/500/600, Thai + Latin subsets via `@fontsource/anuphan`.
**Numeric Font:** Kanit (fallback Anuphan, system-ui), weights 500/600/700 (Latin) and 500/600 (Thai), via `@fontsource/kanit`, always with `font-feature-settings: "tnum" 1`.

**Character:** Anuphan is a calm, legible Thai/Latin sans for reading and labelling; Kanit is the condensed, sporty scoreboard voice that carries every number. Two faces with strictly divided jobs.

### Hierarchy
- **Auth title** (600, 22px, `text-wrap: balance`): the form heading on sign-in screens.
- **Page title** (600, 18px): the single `h1` in the 64px top bar. Pages have no other page-level heading.
- **Panel title** (600, 15px): `h2` in a panel head, with an optional 12px muted sub-line below it. Locked-feature heading is 20px.
- **Body** (400, 14px, 1.55): all running UI text, nav items, table cells, notices.
- **Label** (500, 13px, ink-500): form field labels, fieldset legends, stat labels (13px ink-400), table headers (500, 13px, ink-400).
- **Caption** (400, 12px, ink-400): hints, panel sub-lines, nav group labels, event pills, tags (500).
- **Numerals** (Kanit): stat values 600/34px/1.15; scorebug clock 700 at 40px (header, 30px under 768px), 18px (chip), 14px (row); plan code 700, uppercase, 0.06em tracking at 22/14/12px; table and meter numbers 500 to 600 at 14 to 15px.

### Public page hierarchy
The home page reads at a larger scale on a 16px/1.6 base.
- **Home display** (600, clamp 38 to 60px, 1.24, -0.01em, max 12.5em, balanced): the single `h1`; one phrase may be set in live green via `<em>` (no italics).
- **Home section** (600, clamp 30 to 44px, 1.3, -0.01em, balanced): every section `h2` after the day.
- **Moment title** (600, clamp 26 to 32px, 1.35): the `h2` of each hour in the day.
- **Lede** (400, 19px, 1.65, max 31em; 17px under 860px) under the `h1`; section ledes and moment bodies 18px at 1.65 to 1.7; step text 16px at 1.65 to 1.7.
- **Card heads** (600, 17 to 21px): ledger column heads 17px, step titles 21px, plan facts 17px.
- **Small text** (13 to 15px): nav links 15px, rail captions 13px, "where to set this" lines 14px, notes and captions 12 to 13px.
- **Home clocks** (Kanit): live hero clock and closing clock 700, clamp 64 to 96px, 0.9, -0.02em; moment hour 600, clamp 56 to 84px; step numbers 600/48px; rail hours, needle readout and strip readout 13 to 14px.

### Named Rules
**The Single Numeric Voice Rule.** Any count, price, date, percentage or clock is Kanit with tabular figures: wrap it in `.num` (or use `.lb-table`, whose cells default to Kanit). Words stay Anuphan, including the first column of tables and the unit inside the clock (`<small>วัน</small>`).

**The Plain Heading Rule.** A heading is the first text in its block. No eyebrow, kicker or overline above page, panel, auth or section headings. On `/` a moment's hour and the closing clock stand above their headings; they are display-size clock readings (56px and up), the data the section is about, not labels, and nothing smaller may take that position.

**The Unbroken Loanword Rule.** Thai has no spaces, and the browser's line breaker does not know transliterated loanwords. On `/`, บรอดแคสต์, โปรโมชั่น, คีย์เวิร์ด, แพ็กเกจ and แอดมิน never split across lines: dynamic copy passes through `nb()` in `MainWebsite.jsx`, which wraps them in `.nw` (`white-space: nowrap`); hand-written JSX wraps them in `<span className="nw">` directly. Add a word to the `LOANWORDS` pattern when new copy introduces one.

## Layout

**Shell.** CSS grid: a 232px navy rail (`--rail-w`) beside a fluid main column. The rail is sticky, full height, padded 18px 12px 14px, with brand block, grouped nav and a footer (language switch, log out) pinned to the bottom. The main column starts with a sticky 64px white top bar (`--bar-h`, padding 0 28px): page title left, scorebug chip right (customer panel only). An optional full-width notice strip sits directly under the bar. Content pads 24px 28px 48px.

**Page grid.** `lb-grid-main`: a fluid column plus a 360px side column, 20px gap; panels stack in `lb-stack` with 20px gaps. Stat strips are 4 equal cells divided by soft hairlines.

**Spacing rhythm.** 4 / 8 / 12 / 16 / 20 / 24 / 28px. 20px between panels and inside panel bodies; 16px between meters, form fields and toolbar-to-table; 12px toolbar and row gaps; 8px between buttons and pills.

**Breakpoints (as built).**
- **< 1280px:** the top-bar scorebug chip hides every limit except the single worst one, and only if that one is amber or red; otherwise the limit strip hides entirely.
- **< 1200px:** `lb-grid-main` collapses to one column (side panels move below).
- **< 1024px:** the rail becomes an off-canvas drawer (width min(280px, 86vw), slides in over 200ms with `--ease-out`, navy scrim at 45%), a 40px burger appears in the bar, the closed rail is `inert`, focus moves into the rail on open and back to the burger on close, Escape closes it. Bar and content padding drop to 16px.
- **< 480px:** the sign-in card tightens to 28px 20px 20px padding on 16px page margins.
- **< 768px:** stat strips become 2x2; the header scorebug shrinks to 60px and hides its limit strip; the plan page sets each feature name above its numbers; the admin customer table switches to compact stacked cells with full-width actions (antd `Grid.useBreakpoint().md === false`); legacy panels pad 8px.
- **< 600px:** the top-bar chip's limit strip is hidden completely; full limits live on the Overview page and in notices.

### Public home page (`/`)
**Nav.** Sticky 72px navy bar (`--nav-h`, 64px under 860px), padding 0 64px, ink-700 bottom hairline: brand (34px logo, 18px/600 name), four in-page links (15px rail-text, 30px apart), and on the right a small ghost "เข้าสู่ระบบ" and a small go "ติดต่อเรา". Every contact link on `/` (nav, hero, closing, footer) opens the LINE ID set in the operator panel under Website settings, read from the public `GET /api/subscription/contact` (`useContactUrl`, `front_line-bot/src/components/front/useContactUrl.js`); `LINE_URL` in `siteConfig.js` is only the fallback while that setting is empty. Every section sets `scroll-margin-top: var(--nav-h)`.

**Container.** `.wrap`: max 1440px, centred, padding 0 64px (40px under 1240px, 20px under 860px).

**The day.** A three-column grid inside the same 1440px frame: fluid copy, a 200px rail, a 392px phone column, 32px gutters (190px / 372px / 24px under 1240px). The rail and phone columns are sticky under the nav at full viewport height. The copy column holds the hero (min-height one viewport less the nav, vertically centred) followed by five moment articles (min-height 80vh, 72px vertical padding, max 34rem), one per hour on the rail.

**Section rhythm.** After the day the page alternates field and ground: setup on ground (128px top, 120px bottom), plan on ink-800 (120px), steps on ground (120px), close on ink-900 (128px / 120px), footer on ink-900 with an ink-700 top hairline. All drop to 80px under 860px. Headings open each section; content starts 52px below the heading block (setup grid, steps).
- **Setup:** head max 46rem, then a 1.45fr / 1fr grid, 56px gap: the stage (controls bar plus Flex replicas) beside a two-column ledger (40px between columns' lists, 12px rows divided by `line`).
- **Plan:** 1fr / 1fr, 72px gap, vertically centred: copy and plan facts (16px rows on ink-600 top hairlines) beside a white demo bar holding the header-size scorebug.
- **Steps:** three equal columns, 40px gap (one column, 32px gap, under 860px).

**Breakpoints (as built).**
- **< 1240px:** narrower rail and phone columns, 40px side padding.
- **< 1080px:** the day becomes one column; the rail and phone columns are removed. The hero loses its full-height minimum, each moment shows its own unframed chat below its text, moments lose the dimming and get ink-700 top hairlines, and the day strip appears pinned under the nav once the reader is inside the day. Setup and plan grids stack (40px gap).
- **< 860px:** 64px nav, links and the ghost sign-in hidden, 20px side padding, 80px section padding, steps stack, hero actions stretch to full width.
- **< 768px:** the plan demo's header scorebug keeps its limit strip, wrapped onto its own row under a `line` hairline (the panel hides it at this width).

## Elevation & Depth

The system is flat. Depth comes from tone (navy rail, grey ground, white panels, sunk grey insets) and 1px hairlines. No resting shadow on panels, buttons (antd `primaryShadow`/`defaultShadow`/`dangerShadow` are `none`), tags or the scorebug. The one exception is the form field, which carries a thin lift so it reads as something to fill in (see Field lift). The public page separates sections by field colour. Two objects lift off its white ground, because a navy object on white reads as a hole without one: the phone (ink-800 frame, 1px ink-600 border, `0 30px 60px -24px rgba(14,26,43,.4)`) and the plan demo bar (1px 8% ink border, `0 18px 40px -18px rgba(14,26,43,.25)`). Nothing else on `/` carries a shadow.

### Shadow Vocabulary
- **Overlay** (`box-shadow: 0 8px 24px rgba(14, 26, 43, 0.14)`, antd `boxShadowSecondary`): antd dropdowns, popovers and floating overlays only.
- **Scrim** (`rgba(14, 26, 43, 0.45)`): behind the off-canvas rail on narrow screens.
- **Field lift** (`--field-shadow: 0 1px 2px rgba(14,26,43,.10), 0 2px 6px -1px rgba(14,26,43,.08)`; hover `--field-shadow-hover`): inputs, selects, pickers and number fields in the panels only (`front_line-bot/src/ui/fields.css`). Disabled fields drop it and sit flat.

### Named Rules
**The Hairline Rule.** Separate surfaces with a 1px `line`/`line-soft` border or a tone change, never a shadow. Overlays are the only lifted layer, plus the field lift on form fields.

## Shapes

Gently rounded rectangles: 6px (`--r-sm`) for small controls, the scorebug chip/row and language buttons; 8px (`--r-md`) for buttons, inputs, nav items, avatars, plan options, preview blocks; 10px (`--r-lg`) for panels, stat strips and the header scorebug. Pills (99px) only for tags and the rail "not in plan" badge. Tracks are fully rounded bars (meter 8px tall, radius 4px); the match clock is a ruler of 2px-radius day ticks. Boxes carry full 1px outlines; no box carries a thicker border on one side.

On `/` the same 8px and 10px radii hold for buttons (10px large, 8px small), swatches, the segmented control and the plan demo bar; the setup stage is 12px. Device imitation takes its own radii: the phone 44px outside and 34px on the screen, the unframed chat 18px, chat bubbles 16px with one 4px corner toward the speaker. Flex replicas round in em off their width (1.15em bubble, 0.55em buttons). The day rail is a 2px ink-700 line with 1px minor and 12px major ticks every hour and six hours, 12px round stops and a 2px needle; the mobile strip is the same line laid flat. The one heavier line on the page is a 2px ink-900 rule over each step and under each ledger heading: a typographic rule across an unfilled, unrounded text block, not a box border.

## Components

### Buttons
Antd buttons themed by `front_line-bot/src/ui/theme.js`; confident and plain.
- **Shape:** gently curved (8px), height 40px (32px small, 44px large), weight 600, no shadow.
- **Primary:** navy fill, white text; hover ink-600. One primary per panel or drawer footer.
- **Default:** white fill with hairline border.
- **Danger:** red fill (destructive only).
- **Focus:** 2px live-green outline, 2px offset (global `:focus-visible` in `.lb-app`).
- **Constraint:** Tailwind preflight is loaded globally for the public site and clears button backgrounds. `tokens.css` restores primary, default, danger, disabled, switch, language and burger backgrounds under `html.lb-world`. Any new filled antd control used in the panels must be checked for the same wipe and restored there.

### Save bar
`front_line-bot/src/ui/SaveBar.jsx`, styles in `panel.css` (`.lb-savebar`). The save action of a long form (first used on the customer's Flex settings, `/login/setting`), so it is never below the fold.
- **Placement:** last element of the form column, `position: sticky; bottom: 0`. It bleeds to the card edges (20px, 12px under 768px) and returns to its place at the end of the form. A `.lb-legacy` box holding one switches to `overflow-x: clip`, because a scroll container between the bar and the page would stop it sticking.
- **Stuck look:** while it floats over the form (an IntersectionObserver sentinel sits right after it), the top hairline darkens to `--line` and a soft upward shadow appears (`0 -8px 20px -14px rgba(14,26,43,.35)`). At rest it only has the `--line-soft` hairline.
- **States** (status text on the left, announced with `aria-live`):
  - Clean: "ตรงกับที่บอทใช้อยู่" in ink-400; the button is default and disabled.
  - Unsaved: an 8px navy dot and "มีการเปลี่ยนแปลงที่ยังไม่บันทึก" in ink-900/500; the button turns primary. The change cuts, with no colour fade (`transition: none`).
  - Saving: "กำลังบันทึก…" with the button loading.
  - Saved: an outlined check, "บันทึกแล้ว" and the time in Kanit.
  - Error: the form's message in red-ink with `role="alert"`.
- **Colour:** unsaved is not a pressure state, so it is never amber, and the button is never green.
- **Button:** 44px, 0 24px, 15px/600; full width under 768px.
- **Behaviour:**
  - Ctrl+S / Cmd+S saves when something changed. It reads `e.code === "KeyS"`, because a Thai layout reports "ห" as the key.
  - Closing the tab with unsaved changes asks first.
  - After saving, the form reloads quietly, with no page skeleton.
- **Dirty check:** the form compares a snapshot of its fields with what was loaded, plus the "picture replaced or removed" flags. Editing a field back to the loaded value makes it clean again.

### Admin: customer usage and acting for a customer
- **Customers table:** under each row's scorebug, the limits in use as short labels with Kanit counts (amber or red only through `limitTone`); a "บอทตอบ 14 วัน" column with the total and an 84px navy line (green end dot); the LINE channel count rides in the customer subtitle. Actions: ต่ออายุ (primary), หลังบ้าน (opens the customer's panel), แก้ไข. Below 1200px rows stack instead of scrolling the actions away.
- **Customer drawer** (name click, 680px): identity and chip scorebug, the three actions with one line saying what "เปิดหลังบ้านของลูกค้า" does, then the same `BotActivity` strip and chart as the customer overview and the same `PlanSummary` (days, ruler, limits).
- **Acting for a customer:** the operator gets a two-hour customer token and the owner panel opens in a new tab. A navy band sits under the top bar on every screen ("โหมดแอดมิน: กำลังแก้หลังบ้านแทน …", the second sentence hidden on phones) with "ออกจากโหมดนี้", which clears the customer session and closes the tab; the rail subtitle reads "แอดมินกำลังแก้แทน". The customer's plan and expiry rules apply unchanged.

### Broadcast composer width
The create / edit screen (`.lb-cmp`: form, then the 404px phone column) fills the content area like every other screen up to 1600px, a 1920 screen, and centres beyond that. Its game grid keeps four cards on a laptop and adds cards of about 200px on a wider form rather than stretching them.

### Broadcast list (`/login/broadcast`)
Built from panels straight on the ground (no `lb-legacy` box), 20px apart: `PageToolbar`, a stat strip, the "ส่งทุกวัน" panel, then the "คิวและประวัติการส่ง" panel holding the waiting / sent / failed tabs.
- **Stat strip:** the system strip with the first cell twice as wide. "ส่งรอบถัดไป" shows a picture of what goes out next (48px), the time in 34px Kanit via `whenLabel` (today / tomorrow / yesterday, else `fmtDateTime`) and the name with the daily tag; the picture drops above the time when the cell is narrow. Then daily used / limit (`limitTone`), one-time waiting, and failed (red ink and a link to the Failed tab only above 0). Zero values read in ink-400. Under 768px the first cell takes the full row and the three counts share the second.
- **Content picture (`ContentThumb`):** what a broadcast sends, not a word for its type: the first three game tiles plus "+n", the image, a sunk gift tile for promotions, or the text in a white bubble on the chat wall. Bot output, so it keeps the content's colours. 40px in tables.
- **Failed sends (`RunError`):** the raw LINE error becomes what went wrong (red-ink, 600) and what to do (ink-500, 12px); the raw text sits behind a dotted "รายละเอียดจากระบบ" tooltip. Kinds: missed, token (401/403), quota (429), message (other 4xx), network (5xx, timeout), other.
- **Phone (< 768px, `RowCards`):** both tables become lists built from their own columns: first column as the head, label / value pairs two per line (content and reason full width), actions last; rows divide with hairlines, never cards inside the panel. 20 rows, then "ดูเพิ่ม".

### Public page buttons
Links styled as buttons (`.hp-btn`), never antd.
- **Shape:** 52px high, 0 24px, 10px radius, 16px/600, 10px icon gap, `nowrap`; small size 40px, 0 16px, 8px radius, 14px (nav only).
- **Go:** live-green fill, live-deep text; hover lightens to live-hover. Exactly one per action pair: "ติดต่อสอบถาม" with an outlined message icon.
- **Outline** (light grounds): transparent with a 1px #c3cdd8 border, ink-900 text; hover ink-400 border and a 4% ink wash. On the live-tint close the border is 45% green and the hover wash 8% green. Carries the customer sign-in link in the hero and close.
- **Ghost** (navy nav): transparent with a 1px ink-500 border, white text; hover rail-muted border and a 5% white wash. Carries the nav sign-in.
- **Press:** 1px downward nudge on `:active`; colour and border transitions 140ms `--ease-out`.
- **Pairs:** hero and close show the same pair (go, then outline) in a 12px-gap row 36px under the copy; under 860px both stretch to full width.

### Scorebug (signature)
Plan code, days clock and limit strip in one inline-flex bar with a hairline border, sunk fill, Kanit tabular figures, `role="status"` and a spoken label. Component: `front_line-bot/src/ui/Scorebug.jsx`, `size` = `chip` | `header` | `row`. The home page's plan section shows the header size through `DemoScorebug` in `MainWebsite.jsx`, which reuses the `lb-bug` classes and `limitTone` with fixed Thai demo copy inside a white `.lb-app` bar; it is a picture of the panel, not a second scorebug.
- **Plan block:** navy fill, white uppercase plan code, 0.06em tracking.
- **Days clock:** fill follows `clockTone`: green (text live-deep), amber (text amber-deep), red (white text, label "หมดอายุ"). Number plus a small Anuphan unit.
- **Limit strip:** short label plus `used/limit` in bold; bold turns amber-ink or red-ink by `limitTone`; off limits show "—" in muted grey. The most-pressured amber/red limit is marked `is-worst` for narrow bars.
- **Sizes:** chip 40px high (clock min 74px, 18px figures), top bar; header 72px, 10px radius (clock min 150px, 40px figures), Overview and Plan hero; row 28px (clock min 58px, 14px figures), admin customer rows, where the strip is replaced by a note (expiry date).

### Over the Plan
`front_line-bot/src/ui/overPlan.jsx`. A customer on a smaller plan keeps every item; only the first N open ones in their order go out (server: `back_line-bot/app/services/planItems.js`, and `broadcastQuota.blocked` for scheduled Broadcasts, oldest first). Three pieces, always amber tint: `lb-tag--amber` under the item's switch naming the effect ("เกินแพ็ก ไม่ถูกส่ง", "บอทไม่ตอบ", "ไม่ถูกใช้"); one `OverPlanNote` above the list with the counts and how to choose (drag up, or switch off others); `PlanOverflow` inside the chosen plan on the plan page and in the operator's renewal drawer, one line per feature before the change, ending with "nothing is deleted". Broadcast rows use `BlockedTag` (`RunError.jsx`). Never hide, dim or disable an over-plan item: it stays fully editable.

### Limit Meter
`front_line-bot/src/ui/LimitMeter.jsx`. Label left, `used / limit` (Kanit 15px/600) right, 8px track below. Fill is navy under 70%, amber 70 to 99%, red at 100% (number recoloured to the matching ink; red adds visually-hidden "full" text). Limit 0: no fill, a dashed track (6px dash, 4px gap) and "not in plan" copy. `role="meter"`.

### Match Clock
`front_line-bot/src/ui/MatchClock.jsx`. The plan period as a ruler: one 16px tick a day (one a week past 45 days, every seventh day 22px), 3px apart. Gone days are navy; today is a 30px tick in the `clockTone` colour (green, amber); days still to come are that tone's tint with a hairline. Expired: every tick red tint. Three Kanit labels below (started, today, expires; years only when the period crosses one). No history on it. The start comes from `periodStart`: the latest entry that added days, ignoring manual date fixes, else one plan length before expiry.

### Overview trend (`/login`)
The owner overview: a stat strip whose four cells are buttons (`aria-pressed`) carrying today's count, the change from yesterday and a 30px 14-day line (grey; navy with a green end dot on the pressed cell). The pressed cell picks the series of `TrendChart` (`front_line-bot/src/ui/TrendChart.jsx`): a 2px navy monotone line over a 12% navy fade on hairline grid, Kanit ticks, only the peak labelled. Today is the live dot (one soft ping) and its stretch is drawn open (2/5 dash, ink-400) because the day is still running. Hover or arrow keys show one tooltip with all four counts; a Chart / Table switch keeps every number reachable. The line draws itself once, left to right, on open (1.1s ease-out); switching series cuts. The plan panel on the right holds days left, the match clock ruler, the limit meters and the renew action.

### Plan & renewal page
`front_line-bot/src/components/owner/panel/PlanPage.jsx`, `PlanPhone.jsx`, `samplePromos.jsx`, `plan.css` (`lb-pl-*`). It answers one question: which plan, and how do I get it? One navy board.
- **Headline:** speaks from the customer's own numbers ("คุณมีโปร 6 ใบ แต่ Pro ส่งได้แค่ 5", the shortfall in amber), then the next plan and its extra cost per day. `advise()` picks the plan to light up first: content that fits stays on its plan; a full or still empty account sees the next one up. No claim that the limits do not back ("อย่างน้อย 2 เท่า" is computed).
- **Plans side by side:** cheapest first, trials never listed, radio semantics. The picked column is the only white one and runs down into the white pay bar. A cell carries the limit, "ขาด n" in amber when the customer already has more, "+n" in live-ink on the picked column. From four plans the columns narrow (`is-many`).
- **Sample promotions:** ten drawn cards, the same for every customer, never their uploads; the ones a plan does not send go dark.
- **Phone:** the member's chat for the pressed row on the picked plan, built from the Broadcast and Games replicas. An off feature shows the unanswered message and "บอทไม่ตอบ".
- **Pay bar:** plan, new expiry, price, the operator's payment text, one LINE button. Nothing to copy. `PlanOverflow` sits above it as an amber band when the pick leaves something unused.
- **Below 1180px** the board is one column with the phone last, and a pressed row scrolls to it; below 640px the pay bar sticks to the bottom edge.
- The history is a folded table. The limit-full and expiry strips under the top bar are not shown here.

### Providers and time sets (`/login/game_setting`, `/login/game_setting/:id`)
`front_line-bot/src/components/owner/Game/` (`lb-gp-*`, `games.css`). Work on the left, a 360px phone on the right showing what the customer sees in the chat.
- **Provider list (`Game.jsx`):** providers in the order the menu shows them; a closed one keeps its place. Each row can be opened or closed, picked for a bulk action (open, close, number ranges) and moved by its grip or by typing its place number.
- **Provider page (`Game_Detail.jsx`):** the random number ranges, the games to send, and the time sets with a bar of the day. `GamesDrawer` picks the games; `SetDrawer` edits a set: name, start and end, games in their own order (grip, place number), fixed numbers per game. A set may run past midnight, and one until 23:59 runs to the last second of the day.
- **Order (`parts.jsx`):** `SortList`, `SortRow` and `Grip` are the shared sortable list: drag, keyboard, or the typed place number.
- **Server limits:** percentages 1 to 100, multiplier 1 to 999999, low never above high; anything else is refused with 400.

### Day Rail (signature, `/`)
The 24-hour clock of the home page, in the sticky 200px column of the day. `Rail` in `MainWebsite.jsx`, a `<nav>` labelled "ช่วงเวลาของวัน".
- **Axis:** 06:00 at the top to 06:00 next day at the bottom (`DAY_START`), inset 44px top and bottom; a 2px ink-700 line with 25 ticks (6px ink-600 per hour, 12px ink-500 every six hours).
- **Moment stops:** one link per moment (08:00, 12:00, 15:00, 20:00, 02:00), placed at its hour: Kanit 13px/500 hour right-aligned left of the line, a 12px dot on the line (ink-600 with a 2px ink-900 ring), and a 13px Anuphan caption to the right naming what the bot does then. Rail-muted at rest, white on hover; the active stop turns white with a green dot and a 35% green outline ring.
- **Needle:** a 2px, 26px green bar crossing the line with a green Kanit readout tab (13px/600, live-deep text, 6px radius) to its left. Before the reader enters the day it sits at the visitor's real time (refreshed every 20s); inside the day, scroll position drives it, interpolating minutes between the two moments straddling the viewport centre. It moves with `top` over 160ms `--ease-out`. The active moment switches past 55% of the way to the next.
- **Coupling:** the active stop, the dimmed/active moment article (42% opacity at rest, full when active, its hour turning green), and the phone chat all follow the same index.

### Day Strip (`/`, under 1080px)
The rail laid flat for phones: a 44px ink-900 bar sticky under the nav with an ink-700 bottom hairline, hidden until the reader is inside the day. A green readout tab (Kanit 14px/600) at left, then a 2px ink-600 track with a 10px dot per moment (green when active) and a 2px x 16px green needle, positioned along the same 06:00-to-06:00 axis by the same scroll logic. `aria-hidden`; the moment articles carry the content.

### Phone and Chat Frame (`/`)
`ChatScreen` in `MainWebsite.jsx`, `role="img"` with a spoken summary of the hour.
- **Phone (framed, desktop):** 372px wide, height min(760px, viewport less nav less 84px), at least 520px; ink-800 frame with 1px ink-600 border, 11px padding, 44px radius; screen 34px radius on chat-wall. A 12px rail-muted note under it states the chat is demonstration data.
- **Chat frame (unframed, under 1080px):** full width up to 400px, 18px radius, 1px ink-600 border, chat area capped at 440px.
- **Bar:** 54px ink-700 header with a back chevron, a 30px white avatar and the account name (15px, 600).
- **Log:** scrolls to the newest message; the top 36px fades out through a mask. Conversations stack oldest first with 16px between hours and 10px within one.
- **Bubbles:** member messages live-tint with ink-900 text, radius 16px with the bottom-right corner 4px, 14px/1.45; bot text white, top-left corner 4px, max 236px; a 28px white avatar beside every bot turn; Kanit 10px times beside bubbles; system stamps as centred 11px white pills on 38% navy. Carousels scroll horizontally with snap and an 8px gap.
- **Arrival:** the newest hour's items rise 10px and fade in over 380ms `--ease-out`, staggered 140ms; the first render and reduced motion jump without animation.

### Flex Bubble Replicas (`/`)
`FlexCards.jsx`: HTML copies of the bubbles the backend builds (`back_line-bot/app/controllers/function/*.js` and `buildBonustimeFlex` in `line.controller.js`), in their true anatomy, with demonstration names, figures and authored SVG art.
- **Sizing:** every card is `--bw` wide (232px in the phone, 250px on the setup stage, 236px there under 860px, 240px default) and sets `font-size: calc(var(--bw) / 20)`; all inner measurements are em, so one variable scales the whole card. Corners 1.15em.
- **First card:** 16:9 brand hero, body in the theme colour (fixed 14.3em height) with a white round logo mark tinted in the theme, header, text at 90% white, and two image buttons (outlined log-in, yellow register) at the foot.
- **Provider menu:** theme header with logo and name over a three-per-row grid of provider tiles (0.6em radius, Kanit codes).
- **Game card:** 16:9 game art, body in the game's colour, provider tile and win-rate title, a rounded orange-to-yellow win bar with the Kanit percentage at its end, win / free spin / multiply in three aligned columns, a dashed rule at the foot.
- **Promotion card:** square art with a red "HOT" tag top-left and a theme-coloured foot carrying an outlined "รับโบนัส" button.
- **Labels:** TH, EN and MM sets (`LABELS`) switch with the setup stage's language control; theme colour switches the first card, menu and promo foot, with body colour changes cutting over `--cut`.
- These colours, the HOT red and the gradient bar belong to the bot's output, not to this system; do not reuse them in UI.

### Logo (all surfaces)
The service logo is `front_line-bot/public/logo.svg` (a chat bubble with two text lines and two sparkles on transparent, 468 × 440: bubble and stars in live `#16c172` with the large star rising to live-hover `#2fd486`, text lines in rail-text `#c9d3df`; source and PNG render in `icon-chat-ai/`), set once as `BRAND.logo` in `front_line-bot/src/components/front/siteConfig.js`. It stands on the navy ground with no tile behind it: 34px high in the home nav and footer (`.hp-mark`), 30px high in the panel rail and on the sign-in screens (`.lb-brand-mark.is-plain`). In the customer panel a customer's own icon, when uploaded, replaces it in a 32px cover-cropped tile. Favicon and app icons are square transparent renders of the logo with 6% padding and the text lines in rail-muted `#8193a8` so they read on light and dark browser tabs (`front_line-bot/public/icon_32.png`, `front_line-bot/public/icon_192.png`, `front_line-bot/public/icon_512.png`).

### Sign-in screen (`/login`, `/admin`)
One component, `AuthScreen` in `front_line-bot/src/ui/AuthScreen.jsx`, for both the customer and the operator sign-in. The form is the whole screen: a single column, max 420px, centred both ways on the ink-900 ground (`place-items: center`, 40px 20px page padding, `100dvh`).
- **Brand:** the logo (30px high) and "LINE Bot" in white, centred 24px above the card; it links to `/`.
- **Card:** white surface, 12px radius, 36px 32px 24px padding, shadow `0 16px 40px rgba(0,0,0,.28)` (the one shadow on navy, where the overlay shadow would not read). Auth title, a 14px ink-400 sub, the red-tint error block, two large fields, the full-width primary button.
- **Foot:** inside the card under a 1px `line` hairline (18px above it, 28px above that): © year left, the language dropdown right, opening upward.
- No side copy, demo scorebug or illustration: the screen is for signing in.

### Language switch and flags (all surfaces)
One component, `LangSwitch` in `front_line-bot/src/ui/AppShell.jsx`, used by the panel rail, the sign-in screen and the home page nav and footer. Every language choice shows its flag: Thailand for Thai, the United Kingdom for English, Myanmar for Burmese (`front_line-bot/src/ui/Flag.jsx`, drawn as SVG because Windows renders no flag emoji).
- **Flag:** round in the switch, a 26px circle with a 0 1px 3px shadow (`<Flag round />`). Inline flags elsewhere (the card-language control) stay 21 × 14px (3:2) with a 2px radius and a 1px 22% ink hairline.
- **Control:** a dropdown. The trigger is a 38px white pill (1px `line` border, full radius, 500 14px) holding the current language's flag, its name ("ไทย", "English") and a chevron that turns 180deg while open. The menu is white, 10px radius, 6px padding, the overlay shadow, a 120ms fade-in that reduced motion turns off. It lists only the other languages as 44px rows (flag + name, hover `surface-sunk`). It opens downward from a nav and upward from a foot (`placement="up"`: the panel rail, the sign-in screen and the home footer).
- **Behaviour:** `aria-haspopup="menu"`, the items are `menuitemradio`. Arrow keys open the menu and move between items, Escape closes it and returns focus to the trigger, and a click outside closes it.
- **Home nav:** a 40px trigger with no border, to match `.hp-btn.is-sm`. Under 860px the name is hidden, leaving the flag and the chevron, and the menu aligns to the right edge.
- **Language source:** i18next; switching stores the choice, so the panels open in the language picked on `/`.

### Setup Stage (`/`)
A 12px-radius box with a `line` border: an ink-900 controls bar (18px 24px, fieldsets with 13px rail-muted legends) over a chat-wall card row (28px 24px, 14px gap, horizontal scroll). Controls: five 32px colour swatches (8px radius, 25% white border, checked shows a 2px white outline at 2px offset, keyboard focus a green one) and the card-language segmented control (1px ink-500 border, 8px radius, 32px segments each led by its flag, pressed segment white with ink-900 600 text, `aria-pressed`). The card language starts at the page language and follows it when the page language changes.

### Cards / Containers (Panel)
- **Corner Style:** 10px.
- **Background:** white on the grey ground.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px `line`.
- **Internal Padding:** head 18px 20px 0 (15px/600 title, optional 12px sub, optional right-side extra); body 16px 20px 20px.
- **Stat strip:** 4 cells (2x2 under 768px), 16px 20px padding, 13px label, 34px Kanit value, 12px delta (green up, red down, muted flat); value can take amber/red ink.

### Tags
22px pills, 12px/500, 8px side padding. Neutral (sunk/ink-500), live, amber and red variants using the tint, tint-border and ink of their tone. Used for "your plan", disabled accounts, plan codes in history.

### Notice strip
Full-width strip under the top bar, 10px 28px (16px under 1024px), 14px text, action link pushed right in 600 weight. Red: plan expired (`role="alert"`). Amber: a limit is full (one notice naming the limit), while the plan runs. One notice at a time. A plan about to expire gets no strip: the amber clock in the top bar already says it on every screen.

### Inputs / Fields
- **Style:** antd inputs, 8px radius, rail-muted border (3.1:1), white, the field lift; placeholder ink-400 (5.4:1); sign-in uses size large (44px). Tokens in `front_line-bot/src/ui/theme.js` (`field`), lift and caps in `front_line-bot/src/ui/fields.css`.
- **Web address:** `UrlInput` (`front_line-bot/src/ui/UrlInput.jsx`) shows "https://" as a fixed antd addon in front of the field and never stores it: a scheme typed or pasted ("https://", "http://", "//", repeated, any case, leading spaces) is cut on the spot, and stored values that still carry one are shown without it. The backend's `buildFullUrl` adds https:// back when it builds the Flex buttons. Used for the login and register URLs in the operator's customer form and the customer's home settings.
- **Checkbox and selection:** checked is a navy box with a white tick; "some selected" (the header box) is the same navy box with a 10px white dash, never antd's filled square; hover deepens to ink-600; keyboard focus is the green 2px ring. Selected table rows take a light cool tint (`#eef3f9`, hover `#e4ebf4`, divider `#d9e2ec`), never a dark wash: `colorPrimaryBg`/`colorPrimaryBgHover` are pinned in `front_line-bot/src/ui/theme.js` because antd derives them dark grey from the navy primary, and the checkbox rules live in `front_line-bot/src/ui/fields.css`. Legacy tables keep their 22px `.custom-table-checkbox` box without the old scale transform.
- **Cap:** a 40px right-hand segment (surface-sunk, `line` divider, ink-900 icon) names what the field does: chevron = select, calendar/clock = date/time picker, unit text (`addonAfter`, e.g. "วัน") = number with a unit. Typing-only fields have no cap.
- **Time of day (`TimeField`):** `front_line-bot/src/ui/TimeField.jsx`, the only time input in the owner panel; never an antd `TimePicker` or a dropdown of hours. Pressing the field opens two large digits with up and down arrows: press (the minute moves by 5, hold to keep going), turn the wheel, or type over them; four quick times below. A popover on a computer, a sheet above the number pad on a phone. Thai time, 24 hours.
- **Hover:** border ink-500, lift one step stronger. **Disabled:** `line` border, surface-sunk fill, no lift.
- **Label:** 13px/500 ink-500 above the field, 6px gap; fields 16px apart; hints 12px muted below.
- **Focus:** ink-900 border plus a 2px green ring at 1px offset, over the lift; focus outranks hover. Error fields ring red instead.
- **Error:** antd `status="error"` on the field and a red-tint block (red-ink text, 8px radius, 10px 12px) above the fields with `role="alert"`.
- **Choice lists:** plan options as bordered 8px rows; checked row gets a navy border and sunk fill.

### Navigation
- **Rail item:** 40px high, 0 12px, 8px radius, 14px rail-text, 16px muted icon, 11px gap.
- **Hover:** ink-800 fill, white text. **Active:** ink-700 fill, white text, icon turns green. The active state is a fill, never a side bar.
- **Group label:** 12px rail-muted, 18px above.
- **Locked feature:** an 11px outlined pill "ไม่รวมในแพ็ก" on the right of the item; the route renders the locked state.
- **Language switch:** two 26px outlined buttons (ไทย / EN); pressed one fills rail-text (navy on the sign-in form). Persists to `localStorage.i18nextLngAdmin`.
- **Mobile:** off-canvas rail (see Layout).
- **Public page nav:** see Layout (Public home page). Links are rail-text, white on hover; a skip link ("ข้ามไปเนื้อหา") drops in at 12px from the top on focus, green with live-deep text.

### Tables
antd tables themed with sunk header, ink-500 header text, sunk row hover and soft row borders. Plain `lb-table`: right-aligned Kanit numbers, left-aligned Anuphan first column, 13px/500 headers, zero values in value-zero grey.

### Drawers
Antd drawers (24px padding) for one-step tasks (renew a customer). Anatomy: who block (name, row scorebug) above a soft divider, fieldsets with 13px legends, a navy preview block (old/new expiry in white and green, days line), optional `<details>` for extra fields, history below, footer buttons right-aligned with 8px gap.

### States
- **Loading:** skeletons, never a spinner, in the shape of what is coming (`front_line-bot/src/ui/Skeleton.jsx`, `front_line-bot/src/ui/SkTable.jsx`). Bars are `.lb-sk`: #e6ebf0 on light, ink-700 on the navy rail, 6px radius, a 1.4s opacity pulse (1 to .55, alternate) that reduced motion stops. First status load in the customer panel: `ShellSkeleton` (navy rail, top bar, scorebug-sized strip, a table card and a meter card). A screen whose code is still loading: `PageSkeleton` (heading, toolbar, table). Lists: every table is `SkTable` (a drop-in for antd `Table` that accepts `loading` as a boolean or `{ spinning }`): on first load the real header sits over six skeleton rows in the real columns; on a reload the current rows stay, dimmed to 55% and inert. Figures that are not known yet show a bar, not 0 (the customers strip and filter counts). Before any route's code arrives, `BootSkeleton` (the root `Suspense` fallback in `front_line-bot/src/index.js`) paints the right shape: `HomeSkeleton` on `/` (navy nav, hero lines and buttons, the clock row, the day rail with five stops, the navy phone; rail and phone drop under 1080px), `ShellSkeleton` on `/admin` or `/login` when a session is stored, else `AuthSkeleton` (the centred sign-in card on navy). The panels' own lazy screens fall back to `ShellSkeleton` too. The skeleton styles live in `front_line-bot/src/ui/skeleton.css`, loaded with the entry bundle before `tokens.css`, so every token there carries its value as a fallback (`var(--line, #dde3ea)`). Every skeleton wrapper carries `aria-busy` and a visually hidden "Loading". Submitting buttons keep antd `loading` with a changed label ("กำลังเข้าสู่ระบบ…"); upload dialogs in the legacy screens keep their SweetAlert progress.
- **Empty:** `lb-empty`: centred 14px muted text, 28px 20px padding, max 52ch; used as antd `emptyText`.
- **Error:** network failure shows `lb-empty` with a message and a Retry button; save errors use antd `message.error`; sign-in errors use the red-tint block.
- **Expiring:** amber days clock in the top bar, no notice.
- **Expired:** red notice with renew link, red clock reading "หมดอายุ".
- **Locked:** feature not in plan: rail pill, and the route shows a centred panel (max 560px, 28px muted lock icon, 20px heading, muted body, primary "see plan" button).
- **Limit full:** red meter and red-ink numbers, amber notice naming the limit and linking to the plan page.
- **Limit off (0):** dashed track and "not in plan" text.

### Feature screens (restyled in Phase 2)
Flex look, promotions, keywords, broadcast, providers, Flex buttons, LINE channels and both account screens were restyled in place (markup and styling only; their data logic is unchanged and still sits inside the `lb-panel lb-legacy` surface: 16px padding, horizontal scroll, 8px under 768px). They follow this system through antd controls, `PageToolbar` (limit meter chip, one-line hint with `lb-kbd`, actions on the right), `lb-kbd num` order chips, `lb-tag` statuses, hairline cards and `readOnly()` to disable writes on expired customer accounts. Some MUI Selects remain where swapping them would change value wiring; `tokens.css` gives MUI controls the panel font. Previews that imitate LINE or a Flex card (the phone preview, Flex button images, dark game cards) keep their own look on purpose: they are bot output, not panel UI.

### Motion
State changes (nav fill, scorebug clock tone, meter width and colour, plan option selection) use `--cut: 120ms steps(2, end)`: a two-step cut, not a fade. Only the off-canvas rail slides (200ms, `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`). antd motion durations are 80/120/200ms.

On `/` colour and tone changes still cut (the moment hour turning green, Flex body and promo-foot colour). Movement tied to scrolling eases briefly with `--ease-out`: needle 160ms, moment opacity 240ms, hero clock dimming to 40% opacity 200ms once the reader leaves the hero, button colour 140ms. The only entrance animation is the chat arrival (380ms, 140ms stagger). Smooth in-page scrolling and every animation and transition switch off under `prefers-reduced-motion: reduce`.

### Copy
- Thai is the default; in the panels English mirrors every key in `front_line-bot/src/ui/copy.js` (`useCopy()`). Add both languages for every new panel string. The public page is Thai only for now; its copy lives in `MainWebsite.jsx` and its brand name, mark and links in `siteConfig.js`.
- Thai loanwords stay unbroken (see The Unbroken Loanword Rule).
- Plain words a shop owner uses; product nouns such as Flex, Broadcast and LINE Channel stay in Latin script.
- Dates through `fmtDate`: day, Thai short month, CE year ("14 ธ.ค. 2026" / "14 Dec 2026"); omit the year only for "today". Date-time adds " · HH:mm". Missing values render "—".
- Numbers through `fmtNum` (en-US grouping) and prices through `fmtBaht` ("1,500 ฿").

## Do's and Don'ts

### Do:
- **Do** show plan, days left and limits with the `Scorebug` component at the size the context needs (chip, header, row); never rebuild its parts by hand.
- **Do** derive every limit and clock colour from `limitTone` and `clockTone` (<70% neutral, 70 to 99% amber, 100% red, 0 off; clock green >7 days, amber ≤7, red expired).
- **Do** set every number, date and price in Kanit tabular figures via `.num` or `.lb-table`, and keep words in Anuphan.
- **Do** build new screens from `AppShell`, `Panel`, `Notice`, `LimitMeter`, `MatchClock`, tags and the antd theme, with 20px gaps on the grey ground.
- **Do** keep `.lb-app` on new panel roots and call `useLbWorld()` in panel entry points so portals get the panel font.
- **Do** restore any filled antd control wiped by Tailwind preflight in `tokens.css` under `html.lb-world`.
- **Do** cut state changes with `--cut` (120ms, 2 steps).
- **Do** write Thai first with an English mirror, and format dates as CE ("14 ธ.ค. 2026").
- **Do** cover loading, empty, error, expired, locked and limit-full states on every new data screen.
- **Do** call `useLbWorld()` on any new public surface and scope its rules under its own root class, as the home page does with `.hp`.
- **Do** tell the product through time on `/`: hours in Kanit, positioned on the 06:00-to-06:00 rail, with the phone showing what the bot sends at that hour.
- **Do** show bot output only through the Flex replicas in `FlexCards.jsx`, sized by `--bw`, and keep them matching what the backend builds.
- **Do** pass Thai copy containing loanwords through `nb()` or wrap the word in `.nw`.
- **Do** keep public sections on light grounds (white, ground, live-tint, ground, white, live-tint) under a navy nav and above a navy footer, opening each with a plain heading; navy inside the page belongs to objects only.

### Don't:
- **Don't** put an eyebrow, kicker or overline label above any heading.
- **Don't** mark state with a one-sided border or inset stripe on a rounded box; the active nav item is a fill.
- **Don't** use gradient text, hard offset shadows, or decorative shadows on panels and buttons.
- **Don't** use emoji as icons; use `@ant-design/icons` outlined icons.
- **Don't** use amber or red for anything other than pressure, expiry, disabled, error or destructive actions, and don't use green as a generic accent or button colour; the public page's go action ("ติดต่อเรา" / "ติดต่อสอบถาม") is the only green button.
- **Don't** fade or ease state changes over long durations.
- **Don't** write unscoped world selectors: panel rules stay under `.lb-app` / `html.lb-world`, home rules under `.hp`. Don't remove the `html:not(.lb-world)` Sarabun rules in `App.css`; they are legacy scoping for any route that does not call `useLbWorld()`.
- **Don't** reuse the Flex replicas' colours (theme swatches, provider tiles, HOT red, orange win bar) in interface chrome; they are bot output.
- **Don't** put a small label, kicker or step tag above a public heading; only a display-size clock reading may stand there.
- **Don't** change LINE Flex message output, the webhook, or the data the Flex builders read when restyling feature screens.
- **Don't** treat the legacy feature screens' styling as reference for new work.
