import React from "react";
import { useCopy } from "./copy";
import LimitMeter from "./LimitMeter";
import MatchClock from "./MatchClock";
import { clockTone, fmtDate, fmtNum } from "./format";

/**
 * Days left, the plan period ruler and the limit meters for one customer's status
 * (the shape `/api/subscription/me` and `/customers/:id` both send).
 */
export default function PlanSummary({ status, plans = [] }) {
  const { c, lang } = useCopy();
  const limits = status.usage || [];
  const included = limits.filter((u) => u.limit > 0);
  const excluded = limits.filter((u) => !u.limit);
  const limLabel = (u) => c(`lim_${u.key === "gameTime" ? "game_time" : u.key}`);
  // Cheapest plan on sale that includes everything this one leaves out.
  const upgrade = excluded.length
    ? plans
        .filter((p) => !p.is_trial && p.code !== status.plan_code && excluded.every((u) => Number(p.limits?.[u.key]) > 0))
        .sort((a, b) => a.price - b.price)[0]
    : null;
  const tone = clockTone(status.days_left, status.expired);

  return (
    <>
      <div className={`lb-ov-days tone-${tone}`}>
        {status.expired ? (
          <b className="is-word">{c("ov_expired")}</b>
        ) : (
          <>
            <b>{fmtNum(status.days_left)}</b>
            <span>{c("ov_days_left")}</span>
          </>
        )}
      </div>
      <div className="lb-ov-days-sub">
        {c("period_expires")} <b className="num">{fmtDate(status.expires_at, lang)}</b>
      </div>
      <MatchClock
        expiresAt={status.expires_at}
        daysLeft={status.days_left}
        expired={status.expired}
        history={status.history}
        durationDays={status.plan?.duration_days}
      />

      <div className="lb-ov-sep" />
      {included.map((u) => (
        <LimitMeter key={u.key} label={limLabel(u)} used={u.used} limit={u.limit} />
      ))}
      {excluded.length > 0 && (
        <div className={`lb-excluded ${included.length ? "" : "is-only"}`}>
          <div className="lb-muted" style={{ fontSize: 13 }}>{c("limit_off")}</div>
          <div>{excluded.map(limLabel).join(" · ")}</div>
          {upgrade && <div className="lb-muted" style={{ fontSize: 13, marginTop: 4 }}>{c("included_in", { plan: upgrade.name })}</div>}
        </div>
      )}
    </>
  );
}
