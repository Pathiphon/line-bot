import React from "react";
import { limitTone } from "./format";
import { useCopy } from "./copy";

export default function LimitMeter({ label, used, limit }) {
  const { c } = useCopy();
  const tone = limitTone(used, limit);
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className={`lb-meter tone-${tone}`}>
      <div className="lb-meter-top">
        <span>{label}</span>
        {tone === "off" ? (
          <span className="lb-muted">{c("limit_off")}</span>
        ) : (
          <span className="num">
            {used} / {limit}
            {tone === "red" && <span className="lb-visually-hidden"> {c("limit_full")}</span>}
          </span>
        )}
      </div>
      <div
        className="lb-meter-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit || 0}
        aria-valuenow={tone === "off" ? 0 : used}
      >
        {tone !== "off" && <div className="lb-meter-fill" style={{ width: `${pct}%` }} />}
      </div>
    </div>
  );
}
