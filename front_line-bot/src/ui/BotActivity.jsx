import React, { useState } from "react";
import dayjs from "dayjs";
import { useCopy } from "./copy";
import TrendChart, { Spark } from "./TrendChart";
import { fmtDate, fmtNum } from "./format";

export const METRICS = [
  ["num_bonustime", "metric_bonustime"],
  ["num_bonustime_game", "metric_games"],
  ["num_promotion", "metric_promotion"],
  ["num_keyword", "metric_keyword"],
];
const DAYS = 14;

/**
 * A customer's bot replies over the last 14 days, from the `daily` rows the API sends.
 * One entry per calendar day, oldest first; days without a record count as zero.
 */
export function useActivity(daily = []) {
  const { c, lang } = useCopy();
  const [metric, setMetric] = useState(METRICS[0][0]);
  const [view, setView] = useState("chart");
  const byDate = Object.fromEntries((daily || []).map((d) => [d.date, d]));
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = dayjs().subtract(DAYS - 1 - i, "day");
    return {
      key: d.format("YYYY-MM-DD"),
      label: i === DAYS - 1 ? c("period_today") : fmtDate(d, lang, { year: false }),
      full: fmtDate(d, lang, { year: false }),
    };
  });
  const series = METRICS.map(([key, label]) => ({
    key,
    label: c(label),
    values: days.map((d) => Number(byDate[d.key]?.[key]) || 0),
  }));
  return { days, series, metric, setMetric, view, setView, hasUsage: series.some((s) => s.values.some((v) => v > 0)) };
}

// Today's four counts; each cell carries its 14-day line and picks what the chart draws.
export function ActivityStrip({ act, className = "" }) {
  const { c } = useCopy();
  return (
    <div className={`lb-ov-strip ${className}`} role="group" aria-label={c("ov_pick_metric")}>
      {act.series.map((s) => {
        const v = s.values[DAYS - 1];
        const diff = v - s.values[DAYS - 2];
        return (
          <button type="button" key={s.key} className="lb-ov-cell" aria-pressed={act.metric === s.key} onClick={() => act.setMetric(s.key)}>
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
  );
}

// The chart / table switch, for a panel head.
export function ActivityViewSwitch({ act }) {
  const { c } = useCopy();
  if (!act.hasUsage) return null;
  return (
    <span className="lb-ov-seg" role="group" aria-label={c("usage_title")}>
      {["chart", "table"].map((v) => (
        <button type="button" key={v} aria-pressed={act.view === v} onClick={() => act.setView(v)}>
          {c(`ov_view_${v}`)}
        </button>
      ))}
    </span>
  );
}

// The picked count as a line over 14 days, or all four as a table.
export function ActivityChart({ act }) {
  const { c } = useCopy();
  const { days, series, metric, view, hasUsage } = act;
  if (!hasUsage) return <div className="lb-empty">{c("no_usage")}</div>;
  if (view === "table") {
    return (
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
    );
  }
  const cur = series.find((s) => s.key === metric);
  const total = cur.values.reduce((a, b) => a + b, 0);
  const peak = cur.values.indexOf(Math.max(...cur.values));
  return (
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
  );
}
