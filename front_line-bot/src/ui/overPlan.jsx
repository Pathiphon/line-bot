import React from "react";
import { useCopy } from "./copy";

/**
 * A customer on a smaller plan keeps every item, but only the first `limit` open ones in their order
 * are used (the server cuts the same way: back_line-bot/app/services/planItems.js).
 * Returns the ids of the open items past that, in order. limit 0 = not loaded yet: nothing is marked.
 */
export const overPlanIds = (items, limit) => {
  if (!(limit > 0)) return [];
  return (items || [])
    .filter((i) => Number(i.status) === 0)
    .sort((a, b) => a.order - b.order || a.id - b.id)
    .slice(limit)
    .map((i) => i.id);
};

// The note above a list that has such items: what is happening, then how to choose.
export function OverPlanNote({ children }) {
  return (
    <p className="lb-over-note" role="status">
      {children}
    </p>
  );
}

const ORDER = ["promotion", "keyword", "gameTime", "broadcast", "daily"];

/** What of a customer's content a plan would leave unused: `lost` = feature off, `over` = past the limit. */
export const planOverflow = (usage, limits) => {
  const have = {};
  for (const u of usage || []) {
    have[u.key] = Number(u.used) || 0;
    if (u.key === "broadcast") have.daily = Number(u.daily) || 0;
  }
  const max = { ...limits, daily: Number(limits.broadcastDaily) || 0 };
  const lim = (k) => Number(max[k]) || 0;
  const lost = ORDER.filter((k) => k !== "daily" && have[k] > 0 && lim(k) <= 0);
  const over = ORDER.filter((k) => have[k] > lim(k) && (k === "daily" ? lim("broadcast") > 0 : lim(k) > 0));
  return { have, lim, lost, over, fits: !lost.length && !over.length };
};

/**
 * What a move to another plan does to what the customer already has. Shown before the change, on the
 * customer's plan page and in the operator's renewal drawer. Renders nothing when everything fits.
 *   usage   rows of { key, used } from the server (the broadcast row also has `daily`)
 *   limits  { promotion, keyword, gameTime, broadcast, broadcastDaily }
 */
export function PlanOverflow({ usage, limits, planName, children }) {
  const { c } = useCopy();
  const { have, lim, lost, over, fits } = planOverflow(usage, limits);
  if (fits) return null;
  return (
    <span className="lb-pl-warn">
      {over.map((k) => (
        <span key={k}>{c(k === "daily" && lim(k) === 0 ? "pl_over_daily_none" : `pl_over_${k}`, { used: have[k], limit: lim(k) })}</span>
      ))}
      {lost.length > 0 && <span>{c("pl_warn_lost", { plan: planName, list: lost.map((k) => `${c(`pl_f_${k}`)} ${have[k]}`).join(" · ") })}</span>}
      <span>{c("pl_over_kept")}</span>
      {children}
    </span>
  );
}
