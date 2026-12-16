import React from "react";
import { SyncOutlined } from "@ant-design/icons";
import { Sk } from "../../../ui/Skeleton";
import { limitTone } from "../../../ui/format";
import ContentThumb from "./ContentThumb";
import { whenLabel } from "./DailyPanel";

const running = (row) => row.status === 1 && !row.paused && !row.blocked;

// The earliest send still to come: a one-time broadcast waiting, or the next run of a daily one.
const nextSend = (pending, daily) =>
  [
    ...pending.filter((r) => r.at && !r.blocked).map((r) => ({ at: r.at, name: r.name, items: r.broadcast_items, daily: false })),
    ...daily.filter(running).map((r) => ({ at: r.scheduled_at, name: r.name, items: r.broadcast_items, daily: true })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at))[0];

/**
 * The Broadcast list's stat strip: what goes out next (with a picture of it), then the daily,
 * one-time and failed counts. Follows the system stat strip; the first cell is twice as wide.
 */
export default function BroadcastStrip({ summary, daily, pending, t, lang, onShowFailed }) {
  if (!summary) {
    return (
      <div className="lb-strip lb-bc-strip" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <Sk w={90} h={12} />
            <Sk w={i === 0 ? 180 : 48} h={30} style={{ marginTop: 8 }} />
          </div>
        ))}
      </div>
    );
  }

  const next = nextSend(pending, daily);
  const q = summary.quota || {};
  const runningN = daily.filter(running).length;
  const pausedN = daily.filter((r) => r.status === 1 && r.paused).length;
  const dailyTone = limitTone(q.daily ?? 0, q.dailyLimit ?? 0);

  return (
    <div className="lb-strip lb-bc-strip">
      <div className="lb-bc-next">
        <div className="lb-strip-label">{t("bc_strip_next")}</div>
        {next ? (
          <div className="lb-bc-next-body">
            <ContentThumb items={next.items} size={48} t={t} />
            <div className="lb-bc-next-text">
              <div className="lb-strip-value num">{whenLabel(t, next.at, lang)}</div>
              <div className="lb-bc-next-name">
                <span>{next.name || "—"}</span>
                {next.daily && (
                  <span className="lb-tag lb-bc-daily-tag">
                    <SyncOutlined aria-hidden="true" />
                    {t("bc_daily_tag")}
                  </span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="lb-strip-value num is-zero">—</div>
            <div className="lb-strip-delta">{t("bc_strip_next_none")}</div>
          </>
        )}
      </div>

      <div>
        <div className="lb-strip-label">{t("bc_strip_daily")}</div>
        {q.dailyLimit ? (
          <>
            <div className={`lb-strip-value num tone-${dailyTone}`}>
              {q.daily ?? 0}
              <small> / {q.dailyLimit}</small>
            </div>
            <div className="lb-strip-delta">{t("bc_strip_daily_sub", { running: runningN, paused: pausedN })}</div>
          </>
        ) : (
          <>
            <div className="lb-strip-value num is-zero">—</div>
            <div className="lb-strip-delta">{t("bc_strip_off")}</div>
          </>
        )}
      </div>

      <div>
        <div className="lb-strip-label">{t("bc_strip_once")}</div>
        <div className={`lb-strip-value num${summary.pending ? "" : " is-zero"}`}>{summary.pending}</div>
        <div className="lb-strip-delta">{t("bc_strip_once_sub")}</div>
      </div>

      <div>
        <div className="lb-strip-label">{t("bc_strip_failed")}</div>
        <div className={`lb-strip-value num${summary.failed ? " tone-red" : " is-zero"}`}>{summary.failed}</div>
        {summary.failed ? (
          <button type="button" className="lb-bc-strip-link" onClick={onShowFailed}>
            {t("bc_strip_failed_sub")}
          </button>
        ) : (
          <div className="lb-strip-delta">{t("bc_strip_failed_none")}</div>
        )}
      </div>
    </div>
  );
}
