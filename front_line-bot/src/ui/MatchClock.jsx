import React from "react";
import dayjs from "dayjs";
import { clockTone, fmtDate } from "./format";
import { useCopy } from "./copy";
import { addedDays } from "./history";

// The plan period starts where the latest entry that added days started it. A manual date fix
// ("adjust") moves the end, not the start; when the dates no longer make a period that ends after it
// starts, fall back to one plan length before expiry.
export const periodStart = (expiresAt, history = [], fallbackDays = 30) => {
  const end = dayjs(expiresAt).startOf("day");
  const fallback = end.subtract(fallbackDays || 30, "day");
  const lastAdd = history.find((h) => h.type !== "adjust" && addedDays(h) > 0 && h.new_expires_at);
  if (!lastAdd) return fallback;
  const start = dayjs(lastAdd.new_expires_at).subtract(addedDays(lastAdd), "day").startOf("day");
  return start.isBefore(end) ? start : fallback;
};

/**
 * The plan period as a ruler: one tick a day (a week a tick past 45 days), gone days in navy,
 * today raised in the days-clock tone, the days still to come as tint.
 */
export default function MatchClock({ expiresAt, daysLeft, expired, history = [], durationDays }) {
  const { c, lang } = useCopy();
  const end = dayjs(expiresAt).startOf("day");
  const start = periodStart(expiresAt, history, durationDays);
  const today = dayjs().startOf("day");
  const total = Math.max(1, end.diff(start, "day"));
  const elapsed = expired ? total : Math.min(total, Math.max(0, today.diff(start, "day")));
  const tone = clockTone(daysLeft, expired);
  const unit = total > 45 ? 7 : 1;
  const count = Math.ceil(total / unit);
  // years only when the period crosses one
  const year = start.year() !== end.year();
  const nowTick = expired ? -1 : Math.min(count - 1, Math.floor(elapsed / unit));

  return (
    <div className={`lb-ov-period tone-${tone}`}>
      <div className="lb-ov-ruler" role="img" aria-label={c("ov_ruler_aria", { n: elapsed, total })}>
        {Array.from({ length: count }, (_, i) => (
          <i
            key={i}
            className={i === nowTick ? "is-now" : i < nowTick || expired ? (unit === 1 && i % 7 === 0 ? "is-week" : "") : "is-left"}
          />
        ))}
      </div>
      <div className="lb-ov-ruler-ticks num">
        <span>
          {c("period_started")} <b>{fmtDate(start, lang, { year })}</b>
        </span>
        {!expired && (
          <span>
            {c("period_today")} <b>{fmtDate(today, lang, { year: false })}</b>
          </span>
        )}
        <span>
          {c("period_expires")} <b>{fmtDate(end, lang, { year })}</b>
        </span>
      </div>
    </div>
  );
}
