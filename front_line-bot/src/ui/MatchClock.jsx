import React from "react";
import dayjs from "dayjs";
import { clockTone, fmtDate } from "./format";
import { useCopy } from "./copy";
import { addedDays } from "./history";

// The plan period drawn as a match clock: start, now, final whistle.
// The start is the latest entry that added days; without one, the plan length before expiry.
export const periodStart = (expiresAt, history = [], fallbackDays = 30) => {
  const lastAdd = history.find((h) => addedDays(h) > 0 && h.new_expires_at);
  if (lastAdd) return dayjs(lastAdd.new_expires_at).subtract(addedDays(lastAdd), "day");
  return dayjs(expiresAt).subtract(fallbackDays || 30, "day");
};

export default function MatchClock({ expiresAt, daysLeft, expired, history = [], durationDays, events = [] }) {
  const { c, lang } = useCopy();
  const end = dayjs(expiresAt).startOf("day");
  const start = periodStart(expiresAt, history, durationDays).startOf("day");
  const today = dayjs().startOf("day");
  const total = Math.max(1, end.diff(start, "day"));
  const elapsed = Math.min(total, Math.max(0, today.diff(start, "day")));
  const pct = expired ? 100 : Math.round((elapsed / total) * 100);
  const tone = clockTone(daysLeft, expired);
  // Renewals and plan changes that fall inside this period sit on the track, like match events.
  const marks = events
    .map((e) => ({ ...e, d: dayjs(e.at).startOf("day").diff(start, "day") }))
    .filter((e) => e.d >= 0 && e.d <= total);

  return (
    <div>
      <div
        className="lb-clock-track"
        role="progressbar"
        aria-label={c("period_title")}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={elapsed}
      >
        <div className="lb-clock-elapsed" style={{ width: `${pct}%` }} />
        {marks.map((e) => (
          <span key={e.id} className="lb-clock-mark" style={{ left: `${(e.d / total) * 100}%` }} title={e.label} />
        ))}
        <div className={`lb-clock-now tone-${tone}`} style={{ left: `${pct}%` }} />
      </div>
      <div className="lb-clock-ticks num">
        <span>
          {c("period_started")} <b>{fmtDate(start, lang)}</b>
        </span>
        <span>
          {c("period_today")} <b>{fmtDate(today, lang, { year: false })}</b>
        </span>
        <span>
          {c("period_expires")} <b>{fmtDate(end, lang)}</b>
        </span>
      </div>
    </div>
  );
}
