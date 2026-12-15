import React from "react";
import { Link } from "react-router-dom";
import { Button } from "antd";
import dayjs from "dayjs";
import { useOwnerStatus } from "./useOwnerStatus";
import { useCopy } from "../../../ui/copy";
import { Panel } from "../../../ui/AppShell";
import LimitMeter from "../../../ui/LimitMeter";
import MatchClock from "../../../ui/MatchClock";
import { fmtDate, fmtNum } from "../../../ui/format";
import { describeHistory } from "../../../ui/history";

const METRICS = [
  ["num_bonustime", "metric_bonustime"],
  ["num_bonustime_game", "metric_games"],
  ["num_promotion", "metric_promotion"],
  ["num_keyword", "metric_keyword"],
];

export const historyLabel = (h, meta, c, lang) => {
  const days = meta.days > 0 ? ` ${c("plus_days", { n: meta.days })}` : "";
  const plan = h.plan_code ? ` · ${String(h.plan_code).toUpperCase()}` : "";
  return `${c(`type_${meta.type}`)}${days}${plan} · ${fmtDate(h.createdAt, lang)}`;
};

export default function Overview() {
  const { status } = useOwnerStatus();
  const { c, lang } = useCopy();
  // One row per calendar day, newest first; days without a record count as zero.
  const byDate = Object.fromEntries((status.daily || []).map((d) => [d.date, d]));
  const daily = Array.from({ length: 14 }, (_, i) => {
    const date = dayjs().subtract(i, "day").format("YYYY-MM-DD");
    return byDate[date] || { date };
  });
  const hasUsage = (status.daily || []).some((d) => METRICS.some(([f]) => Number(d[f]) > 0));
  const today = dayjs().format("YYYY-MM-DD");
  const yesterday = dayjs().subtract(1, "day").format("YYYY-MM-DD");
  const rowToday = byDate[today] || {};
  const rowYesterday = byDate[yesterday] || {};
  const limits = status.usage || [];
  const included = limits.filter((u) => u.limit > 0);
  const excluded = limits.filter((u) => !u.limit);
  const limLabel = (u) => c(`lim_${u.key === "gameTime" ? "game_time" : u.key}`);
  // Cheapest plan on sale that includes everything this one leaves out.
  const upgrade = excluded.length
    ? (status.plans || [])
        .filter((p) => !p.is_trial && p.code !== status.plan_code && excluded.every((u) => Number(p.limits?.[u.key]) > 0))
        .sort((a, b) => a.price - b.price)[0]
    : null;
  const meta = describeHistory(status.history || []);

  return (
    <div className="lb-grid-main">
      <div className="lb-stack">
        <section aria-label={c("today_activity")}>
          <div className="lb-strip">
            {METRICS.map(([field, label]) => {
              const v = Number(rowToday[field]) || 0;
              const diff = v - (Number(rowYesterday[field]) || 0);
              return (
                <div key={field}>
                  <div className="lb-strip-label">{c(label)}</div>
                  <div className="lb-strip-value num">{fmtNum(v)}</div>
                  <div className={`lb-strip-delta num ${diff > 0 ? "up" : diff < 0 ? "down" : ""}`}>
                    {diff > 0 ? "+" : diff < 0 ? "−" : "±"}
                    {fmtNum(Math.abs(diff))} {c("vs_yesterday")}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <Panel
          title={c("period_title")}
          sub={
            status.plan
              ? `${status.plan_name} · ${status.plan.duration_days} ${c("days")}`
              : status.plan_name
          }
        >
          <MatchClock
            expiresAt={status.expires_at}
            daysLeft={status.days_left}
            expired={status.expired}
            history={status.history}
            events={(status.history || []).map((h) => ({ id: h.id, at: h.createdAt, label: historyLabel(h, meta.get(h.id), c, lang) }))}
            durationDays={status.plan?.duration_days}
          />
          {status.history?.length > 0 && (
            <div className="lb-events">
              {status.history.slice(0, 4).map((h) => (
                <span className="lb-event" key={h.id}>
                  {historyLabel(h, meta.get(h.id), c, lang)}
                </span>
              ))}
            </div>
          )}
        </Panel>

        <Panel title={c("usage_title")} sub={c("usage_note")} bodyStyle={{ paddingTop: 8, overflowX: "auto" }}>
          {!hasUsage ? (
            <div className="lb-empty">{c("no_usage")}</div>
          ) : (
            <table className="lb-table num">
              <thead>
                <tr>
                  <th scope="col">{c("date")}</th>
                  {METRICS.map(([field, label]) => (
                    <th scope="col" key={field}>
                      {c(label)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {daily.map((d) => (
                  <tr key={d.date}>
                    <td>{fmtDate(d.date, lang, { year: false })}</td>
                    {METRICS.map(([field]) => (
                      <td key={field} className={Number(d[field]) ? "" : "is-zero"}>
                        {fmtNum(Number(d[field]) || 0)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>

      <div className="lb-stack">
        <Panel title={`${c("limits_title")} ${status.plan_name || ""}`}>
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
          <Link to="/login/plan">
            <Button type="primary" block size="large" style={{ marginTop: 22 }}>
              {c("see_plan")}
            </Button>
          </Link>
          <p className="lb-muted" style={{ fontSize: 13, margin: "10px 0 0" }}>
            {c("renew_hint")}
          </p>
        </Panel>
      </div>
    </div>
  );
}
