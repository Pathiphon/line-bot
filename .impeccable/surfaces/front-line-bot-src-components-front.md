---
version: 1
slug: "front-line-bot-src-components-front"
primary_target: "front_line-bot/src/components/front"
related_targets: []
---

# Surface: public home page (/)

Mode: Persuade. The public front door of the LINE Flex bot rental service. Thai copy.

Audience and job: website operators (game sites) who want their own LINE OA to answer members with branded Flex cards around the clock. They should leave believing the bot works by itself all day in their brand, and act: add the service's LINE to ask (primary) or, if already a customer, sign in at /login (secondary).

Proof/content: the real Flex anatomy this product emits (first card in theme colour with logo, header/content text and register/login image buttons; game cards with win-rate bar, free spin, multiplier; square promotion cards with HOT tag and "รับโบนัส"), the real panel Scorebug. Demo figures are synthetic and labelled. No prices, testimonials, customer logos or counts; plans described without prices. Neutral business wording, no gambling promotion language.

Constraints: panel styles stay scoped; the public page may set html.lb-world via useLbWorld to drop the legacy Sarabun override. LINE contact URL is a placeholder constant until the owner supplies it. LINE is a trademark of LY Corporation: no LINE brand green, no LINE logo, footer disclaimer.

## Direction contract

THESIS: The page is one day of the bot's life. Scrolling advances a 24-hour clock and a pinned phone shows what the bot sends at that hour. Refuses the split hero over a row of equal feature cards.

OWN-WORLD: White page under a navy nav (#0E1A2B), navy kept for chrome (nav, phone strip, footer) and objects (phone, setup control bar, plan block); plan and close on live-tint; broadcast green as #0d9a58 for large display text on light; broadcast green (#16C172) only for live time, the needle and the primary action; amber only for the HOT/limit cues the product itself uses. Kanit tabular for every clock, figure and hour; Anuphan for all text. Hairline rails, 8-10px radii, a phone drawn as a flat navy frame, Flex bubbles rendered at true anatomy.

STORY: The visitor sees the bot answering in a real chat at the hour it is now, scrolls through 08:00 game cards, 12:00 broadcast, 15:00 schedule change, 20:00 keyword, 02:00 night reply, then sees what the team sets up versus what they manage, the plan scorebug, the three steps to start, FAQ, and adds the LINE.

FIRST VIEWPORT: 76px nav (mark, links, sign-in ghost, contact go "ติดต่อเรา"). Left 560px: 60px Anuphan headline with green emphasis, lede, green "ติดต่อสอบถาม" + outline "เข้าสู่ระบบลูกค้า", then an 88px Kanit live clock reading the visitor's actual time with what the bot is sending now. Centre 120px: vertical day rail 06:00 to 06:00 with moment dots and a green needle. Right: 380px phone, sticky, showing the chat for the current hour.

FORM: 24-hour match clock, position 3 on my ordered list, seed:cef4330600066c6c. Signature interaction: scroll-linked needle and readout interpolating time between moments; chat cuts to the next moment with a typing beat; reduced motion swaps without animation.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Real LINE OA link for the primary action.
- English version of the public page.
