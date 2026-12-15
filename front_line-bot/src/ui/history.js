import dayjs from "dayjs";

// Older entries carry no day count; derive it from the expiry dates.
export const addedDays = (h) => {
  if (h.days_added > 0) return h.days_added;
  if (!h.previous_expires_at || !h.new_expires_at) return 0;
  return Math.max(0, dayjs(h.new_expires_at).diff(dayjs(h.previous_expires_at), "day"));
};

/**
 * What each history entry means, for display. Entries recorded before the plans table
 * existed are typed "legacy"; read them against the same customer's previous entry:
 * a plan code change is a plan change, added days a renewal. Account creation wrote the same
 * date on both sides, which is how an opening entry is recognised even when the list is cut short.
 * `list` is newest first. Returns Map(id -> { type, days }).
 */
export const describeHistory = (list = []) => {
  const out = new Map();
  list.forEach((h, i) => {
    const days = addedDays(h);
    let type = h.type || "legacy";
    if (type === "legacy") {
      const earlier = list.slice(i + 1).find((e) => !h.ownerId || e.ownerId === h.ownerId);
      const sameDates = String(h.previous_expires_at) === String(h.new_expires_at);
      if (sameDates && (!earlier || days === 0)) type = earlier ? "adjust" : "create";
      else if (earlier && earlier.plan_code && h.plan_code && earlier.plan_code !== h.plan_code) type = "change_plan";
      else if (days > 0) type = "renew";
      else type = "adjust";
    }
    out.set(h.id, { type, days });
  });
  return out;
};
