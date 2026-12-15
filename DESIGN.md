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
  chat-wall: "#8fa1b6"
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

<!-- impeccable:design-map -->
Name: LINE Bot Panels
Colors: primary: ink-900 #0e1a2b; secondary: live #16c172; tertiary: amber #ffb020; neutral: ink-500 #3b4d64; primary: ink-800 #142338; primary: ink-700 #1b2a40; primary: ink-600 #2a3b53 (+23 more in the sidecar)
Fonts: Anuphan (auth-title, page-title, panel-title, body, label, caption, home-display, home-section, home-moment-title, home-lede, home-body); Kanit (num-stat, num-clock-header, num-clock-chip, num-plan-code, num-cell, num-home-clock, num-moment-hour, num-rail)
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 20px, 2xl 24px, 3xl 28px
Radius: sm 6px, md 8px, lg 10px, pill 99px
North Star: "Live Match Broadcast"
Rules:
- The Severity Ramp Rule. Every limit uses `limitTone(used, limit)` from `front_line-bot/src/ui/format.js` (the home page's demo scorebug included): under 70% neutral (navy/ink), 70 to 99% amber, 100% red, limit 0 means the feature is off (dashed track, "not in plan" copy).
- (+6 more)
Elevation:
- Overlay: 0 8px 24px rgba(14, 26, 43, 0.14)
- (+2 more)
Don't:
- Don't put an eyebrow, kicker or overline label above any heading.
- Don't mark state with a one-sided border or inset stripe on a rounded box; the active nav item is a fill.
- Don't use gradient text, hard offset shadows, or decorative shadows on panels and buttons.
- Don't use emoji as icons; use `@ant-design/icons` outlined icons.
- Don't use amber or red for anything other than pressure, expiry, disabled, error or destructive actions, and don't use green as a generic accent or button colour; the public page's go action ("ติดต่อเรา" / "ติดต่อสอบถาม") is the only...
- Don't fade or ease state changes over long durations.
- Don't write unscoped world selectors: panel rules stay under `.lb-app` / `html.lb-world`, home rules under `.hp`.
- Don't reuse the Flex replicas' colours (theme swatches, provider tiles, HOT red, orange win bar) in interface chrome; they are bot output.
- (+3 more)
Map: front_line-bot/src/ui/useLbWorld.js
Map: front_line-bot/src/ui/tokens.css
Map: front_line-bot/src/ui/panel.css
Map: front_line-bot/public/logo.svg
Map: front_line-bot/src/ui/format.js
Map: front_line-bot/src/components/front/useContactUrl.js
Map: front_line-bot/src/ui/fields.css
Map: front_line-bot/src/ui/theme.js
Full: .impeccable/design-full.md (read a section when you need its detail)
