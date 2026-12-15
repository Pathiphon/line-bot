import React, { useEffect, useRef, useState } from "react";
import { fmtNum } from "./format";

// Monotone cubic through the points: soft, but never dips below a zero day or overshoots a peak.
export const smoothPath = (pts) => {
  const n = pts.length;
  if (n < 2) return n ? `M${pts[0][0]},${pts[0][1]}` : "";
  const dx = [];
  const m = [];
  const t = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    d += `C${pts[i][0] + h / 3},${pts[i][1] + (t[i] * h) / 3} ${pts[i + 1][0] - h / 3},${pts[i + 1][1] - (t[i + 1] * h) / 3} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
};

// A round top for the y axis with four even steps.
const niceMax = (v) => {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const s = [1, 2, 2.5, 5, 10].find((k) => k * p * 4 >= v);
  return s * p * 4;
};

const useWidth = () => {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
};

// The small line under each count in the stat strip: the same 14 days, no axes. Today is the dot.
export function Spark({ values }) {
  const [ref, W] = useWidth();
  const H = 30;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * (W - 8) + 4, H - 4 - (v / max) * (H - 10)]);
  const last = pts[pts.length - 1];
  return (
    <svg ref={ref} className="lb-ov-spark" viewBox={`0 0 ${W || 1} ${H}`} aria-hidden="true" focusable="false">
      {W > 0 && (
        <>
          <line className="base" x1={0} x2={W} y1={H - 1} y2={H - 1} />
          <path d={smoothPath(pts)} />
          <circle cx={last[0]} cy={last[1]} r={3.5} />
        </>
      )}
    </svg>
  );
}

/**
 * One series over the last days as a soft line with a faded fill. The last point is today, still running:
 * its stretch is drawn open and its dot is the live green. Hover or arrow keys read every series for a day.
 * `days`: [{ key, label }] oldest first; `series`: [{ key, label, values }]; `active`: the key drawn.
 */
export default function TrendChart({ days, series, active, ariaLabel, todaySoFar }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const tipRef = useRef(null);
  const [tipLeft, setTipLeft] = useState(0);
  const cur = series.find((s) => s.key === active) || series[0];
  const vals = cur.values;
  const n = vals.length;
  const small = W < 520;
  const PL = 34;
  const PR = 14;
  const PT = 18;
  const PH = small ? 170 : 230;
  const H = PT + PH + 28;
  const max = niceMax(Math.max(...vals));
  const x = (i) => PL + (i / Math.max(1, n - 1)) * (W - PL - PR);
  const y = (v) => PT + PH - (v / max) * PH;
  const pts = vals.map((v, i) => [x(i), y(v)]);
  const peak = vals.indexOf(Math.max(...vals));
  const every = small ? 3 : 2;

  useEffect(() => {
    if (hover === null || !tipRef.current) return;
    const tw = tipRef.current.offsetWidth;
    const left = x(hover) + 14 + tw > W ? x(hover) - 14 - tw : x(hover) + 14;
    setTipLeft(Math.max(0, left));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hover, W, active]);

  const pick = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    return best;
  };
  const onKey = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setHover((h) => (h === null ? n - 1 : Math.min(n - 1, Math.max(0, h + (e.key === "ArrowRight" ? 1 : -1)))));
  };

  return (
    <div ref={ref} className="lb-ov-chart" tabIndex={0} role="group" aria-label={ariaLabel} onKeyDown={onKey} onBlur={() => setHover(null)}>
      {W > 0 && (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          height={H}
          onPointerMove={(e) => setHover(pick(e))}
          onPointerLeave={() => setHover(null)}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id="lbOvFade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0e1a2b" stopOpacity="0.12" />
              <stop offset="1" stopColor="#0e1a2b" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="lb-ov-axis">
            {[0, 1, 2, 3, 4].map((k) => {
              const v = (max / 4) * k;
              return (
                <g key={k}>
                  <line className={k === 0 ? "zero" : ""} x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} />
                  <text x={PL - 8} y={y(v) + 4} textAnchor="end">
                    {fmtNum(v)}
                  </text>
                </g>
              );
            })}
            {days.map((d, i) => {
              const isToday = i === n - 1;
              if (!isToday && (n - 1 - i) % every !== 0) return null;
              if (!isToday && n - 1 - i < every) return null;
              return (
                <text key={d.key} x={x(i)} y={PT + PH + 20} textAnchor={isToday ? "end" : "middle"} className={isToday ? "today" : ""}>
                  {d.label}
                </text>
              );
            })}
          </g>
          <g className="lb-ov-reveal">
            <path d={`${smoothPath(pts)}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#lbOvFade)" />
            <path className="lb-ov-line" d={smoothPath(pts.slice(0, n - 1))} />
            {todaySoFar && <path className="lb-ov-line is-open" d={`M${pts[n - 2][0]},${pts[n - 2][1]}L${pts[n - 1][0]},${pts[n - 1][1]}`} />}
            {vals[peak] > 0 && peak !== n - 1 && hover !== peak && (
              <text className="lb-ov-peak" x={x(peak)} y={y(vals[peak]) - 9} textAnchor="middle">
                {fmtNum(vals[peak])}
              </text>
            )}
          </g>
          <circle className="lb-ov-ping" cx={x(n - 1)} cy={y(vals[n - 1])} r={4.5} />
          <circle className="lb-ov-today" cx={x(n - 1)} cy={y(vals[n - 1])} r={5} />
          {hover !== null && (
            <g>
              <line className="lb-ov-cross" x1={x(hover)} x2={x(hover)} y1={PT} y2={PT + PH} />
              {hover !== n - 1 && <circle className="lb-ov-dot" cx={x(hover)} cy={y(vals[hover])} r={5} />}
            </g>
          )}
        </svg>
      )}
      {hover !== null && (
        <div ref={tipRef} className="lb-ov-tip" style={{ left: tipLeft, top: PT }} aria-hidden="true">
          <div className="lb-ov-tip-date">{hover === n - 1 && todaySoFar ? `${todaySoFar} · ${days[hover].full}` : days[hover].full}</div>
          {series.map((s) => (
            <div key={s.key} className={`lb-ov-tip-row ${s.key === active ? "is-on" : ""}`}>
              <span>{s.label}</span>
              <b>{fmtNum(s.values[hover])}</b>
            </div>
          ))}
        </div>
      )}
      {/* what the tooltip shows, for screen readers following the arrow keys */}
      <div className="lb-visually-hidden" aria-live="polite">
        {hover !== null ? `${days[hover].full}: ${series.map((s) => `${s.label} ${s.values[hover]}`).join(", ")}` : ""}
      </div>
    </div>
  );
}
