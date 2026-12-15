import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "antd";
import dayjs from "dayjs";
import { useOwnerStatus } from "./useOwnerStatus";
import { useCopy } from "../../../ui/copy";
import { Panel } from "../../../ui/AppShell";
import LimitMeter from "../../../ui/LimitMeter";
import MatchClock from "../../../ui/MatchClock";
import TrendChart, { Spark } from "../../../ui/TrendChart";
import { clockTone, fmtDate, fmtNum } from "../../../ui/format";

const METRICS = [
  ["num_bonustime", "metric_bonustime"],
  ["num_bonustime_game", "metric_games"],
  ["num_promotion", "metric_promotion"],
  ["num_keyword", "metric_keyword"],
];
const DAYS = 14;

export default function Overview() {
  const { status } = useOwnerStatus();
  const { c, lang } = useCopy();
  const [metric, setMetric] = useState(METRICS[0][0]);
  const [view, setView] = useState("chart");

  // One entry per calendar day, oldest first; days without a record count as zero.
  const byDate = Object.fromEntries((status.daily || []).map((d) => [d.date, d]));
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = dayjs().subtract(DAYS - 1 - i, "day");
    const isToday = i === DAYS - 1;
    return {
      key: d.format("YYYY-MM-DD"),
      label: isToday ? c("period_today") : fmtDate(d, lang, { year: false }),
      full: fmtDate(d, lang, { year: false }),
    };
  });
  const series = METRICS.map(([key, label]) => ({
    key,
    label: c(label),
    values: days.map((d) => Number(byDate[d.key]?.[key]) || 0),
  }));
  const hasUsage = series.some((s) => s.values.some((v) => v > 0));
  const cur = series.find((s) => s.key === metric);
  const total = cur.values.reduce((a, b) => a + b, 0);
  const peak = cur.values.indexOf(Math.max(...cur.values));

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
  const tone = clockTone(status.days_left, status.expired);

  return (
    <div className="lb-grid-main">
      <div className="lb-stack">
        <section aria-label={c("today_activity")}>
          <div className="lb-ov-strip" role="group" aria-label={c("ov_pick_metric")}>
            {series.map((s) => {
              const v = s.values[DAYS - 1];
              const diff = v - s.values[DAYS - 2];
              return (
                <button
                  type="button"
                  key={s.key}
                  className="lb-ov-cell"
                  aria-pressed={metric === s.key}
                  onClick={() => setMetric(s.key)}
                >
                  <span className="lb-ov-cell-label">{s.label}</span>
                  <span className="lb-ov-cell-value">{fmtNum(v)}</span>
                  <span className={`lb-ov-cell-delta num ${diff > 0 ? "up" : diff < 0 ? "down" : ""}`}>
                    {diff > 0 ? "+" : diff < 0 ? "−" : "±"}
                    {fmtNum(Math.abs(diff))} {c("vs_yesterday")}
                  </span>
                  <Spark values={s.values} />
                </button>
              );
            })}
          </div>
        </section>

        <Panel
          title={c("usage_title")}
          sub={c("usage_note")}
          extra={
            hasUsage && (
              <span className="lb-ov-seg" role="group" aria-label={c("usage_title")}>
                {["chart", "table"].map((v) => (
                  <button type="button" key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                    {c(`ov_view_${v}`)}
                  </button>
                ))}
              </span>
            )
          }
        >
          {!hasUsage ? (
            <div className="lb-empty">{c("no_usage")}</div>
          ) : view === "chart" ? (
            <>
              <div className="lb-ov-sum">
                <div>
                  <span>{c("ov_total", { metric: cur.label })}</span>
                  <b>{fmtNum(total)}</b>
                </div>
                <div>
                  <span>{c("ov_peak")}</span>
                  <b>
                    {fmtNum(cur.values[peak])}
                    <small>{days[peak].full}</small>
                  </b>
                </div>
              </div>
              <TrendChart
                days={days}
                series={series}
                active={metric}
                todaySoFar={c("ov_today_so_far")}
                ariaLabel={c("ov_chart_aria", { metric: cur.label, total: fmtNum(total), peak: fmtNum(cur.values[peak]), date: days[peak].full })}
              />
            </>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="lb-table num">
                <thead>
                  <tr>
                    <th scope="col">{c("date")}</th>
                    {series.map((s) => (
                      <th scope="col" key={s.key}>
                        {s.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...days].reverse().map((d, r) => {
                    const i = DAYS - 1 - r;
                    return (
                      <tr key={d.key}>
                        <td>{d.label}</td>
                        {series.map((s) => (
                          <td key={s.key} className={s.values[i] ? "" : "is-zero"}>
                            {fmtNum(s.values[i])}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <div className="lb-stack">
        <Panel
          title={c("ov_plan_title", { plan: status.plan_name || "" })}
          sub={status.plan ? c("ov_plan_cycle", { n: status.plan.duration_days }) : null}
        >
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
