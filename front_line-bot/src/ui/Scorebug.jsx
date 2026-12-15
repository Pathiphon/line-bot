import React from "react";
import { clockTone, limitTone } from "./format";
import { useCopy } from "./copy";

const SHORT = {
  th: { promotion: "โปร", gameTime: "เวลาเกม", keyword: "คีย์เวิร์ด", broadcast: "Broadcast" },
  en: { promotion: "Promo", gameTime: "Times", keyword: "Keywords", broadcast: "Broadcast" },
};

/**
 * The broadcast scorebug: plan code, days clock, limit strip. One anatomy at three sizes.
 * size: "chip" (top bar) | "header" (overview) | "row" (admin table)
 */
export default function Scorebug({ size = "chip", planCode, planName, daysLeft = 0, expired = false, usage = [], note, className = "" }) {
  const { c, lang } = useCopy();
  const tone = clockTone(daysLeft, expired);
  const shown = usage.filter((u) => size !== "row" || u.limit > 0);
  // On narrow bars only the limit under the most pressure stays visible (if it is amber or red).
  const ratio = (u) => (u.limit ? u.used / u.limit : -1);
  const worst = shown.reduce((w, u) => (ratio(u) > ratio(w || {}) ? u : w), null);
  const worstKey = worst && ["amber", "red"].includes(limitTone(worst.used, worst.limit)) ? worst.key : null;
  const label = `${c("plan_label")} ${planName || planCode || "—"}, ${expired ? c("expired_short") : `${daysLeft} ${c("days")}`}`;

  return (
    <div className={`lb-bug lb-bug--${size} ${className}`} role="status" aria-label={label}>
      <div className="lb-bug-plan" title={planName}>{planCode || "—"}</div>
      <div className={`lb-bug-clock tone-${tone}`}>
        {expired ? (
          <span>{c("expired_short")}</span>
        ) : (
          <>
            {daysLeft}
            <small>{c("days")}</small>
          </>
        )}
      </div>
      {size === "row" ? (
        note ? <div className="lb-bug-lims">{note}</div> : null
      ) : (
        shown.length > 0 && (
          <div className="lb-bug-lims">
            {shown.map((u) => {
              const t = limitTone(u.used, u.limit);
              return (
                <span key={u.key} className={`tone-${t} ${u.key === worstKey ? "is-worst" : ""}`}>
                  {SHORT[lang][u.key]} {t === "off" ? "—" : <b>{u.used}/{u.limit}</b>}
                </span>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
