---
version: 1
slug: "front-line-bot-src-components-owner"
primary_target: "front_line-bot/src/components/owner"
related_targets: ["front_line-bot/src/components/back"]
---

# Surface: customer panel (/login) and operator panel (/admin)

Mode: Operate. Both panels share one shell and one visual world; admin adds customer and plan management.

Audience and job: operator renews/changes plans after a bank transfer and onboards customers; the customer keeps bot content current and must always know plan, days left and limit usage. Payment stays manual.

Constraints: LINE Flex output, the webhook and the data the Flex builders read must not change. Existing feature screens (Flex settings, games, promotions, keywords, broadcast, providers, buttons, tokens) move into the new shell in Phase 1 and are redesigned in Phase 2.

Phase 1 scope: plans in DB + renewal API; new shell for both panels; both login screens; customer Overview and Plan & renewal pages; expired read-only mode; admin Customers list with one-step renew, Plans editor, Payment settings, Renewal history.

## Direction contract

THESIS: Every customer account is a live match on air. A broadcast scorebug, the same anatomy everywhere, always shows plan, days left and limit usage. Refuses the category default of a grey dashboard with a plan badge buried in a settings page.

OWN-WORLD: Night-match navy rail (#0E1A2B) beside a cool pitch-side ground (#EEF1F4) with white working surfaces; broadcast green (#16C172) marks live/active and the days clock; amber (#FFB020) and red (#E5484D) only for limit pressure and expiry. Kanit carries every number in tabular figures; Anuphan carries all UI text. Hairline borders, 8–10px radii, no decorative shadow.

STORY: The customer opens the panel, reads the scorebug before anything else, sees today's bot activity and the current plan period on a match-clock line, and knows exactly what to do when days run low. The operator scans customers by their scorebugs and renews one in a single drawer.

FIRST VIEWPORT: Left: 232px navy rail with product name, grouped nav (Overview; Bot content: Flex, Games & times, Promotions, Keywords, Broadcast; Account: Plan & renewal, Login). Top: 64px white bar, page title left, scorebug right (plan code block · green days clock · limits strip). Body: today's activity strip (4 tabular counts with day-over-day delta), the plan-period match-clock line with renewal events, 7-day usage table; right column: limits on the shared severity ramp and the primary "Plan & renewal" action. Admin: same shell, scorebug replaced by system counts; body is the customer table whose rows carry mini scorebugs and a Renew action.

FORM: Live Match Broadcast, position 4 on my ordered grounded list, seed:cec85cb7da830c89. Raises: tabular single numeric voice (from Datamatics); one severity ramp for every limit, <70% neutral, 70–99% amber, 100% red (from Star Atlas); one scorebug anatomy at three sizes: shell chip, overview header, admin row (from Bitmap Specimen); state changes cut in one 120ms step, no fades (from Acetate Manual).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Plan names, prices and limits are set by the operator in the Plans editor.
- Phase 2: redesign remaining feature screens in this world.
