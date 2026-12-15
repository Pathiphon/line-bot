import React, { useState } from "react";
import { Button } from "antd";
import { CopyOutlined, CheckOutlined } from "@ant-design/icons";
import { useOwnerStatus } from "./useOwnerStatus";
import { useCopy } from "../../../ui/copy";
import { Panel } from "../../../ui/AppShell";
import Scorebug from "../../../ui/Scorebug";
import { describeHistory } from "../../../ui/history";
import { fmtBaht, fmtDate } from "../../../ui/format";

const FEATURES = [
  ["promotion", "lim_promotion"],
  ["gameTime", "lim_game_time"],
  ["keyword", "lim_keyword"],
  ["broadcast", "lim_broadcast"],
  ["broadcastDaily", "lim_broadcast_daily"],
];

function CopyValue({ label, value }) {
  const { c } = useCopy();
  const [done, setDone] = useState(false);
  if (!value) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch (e) {
      /* clipboard blocked: the value stays selectable */
    }
  };
  return (
    <div className="lb-copy-row">
      <div>
        <div className="lb-muted" style={{ fontSize: 12 }}>
          {label}
        </div>
        <div className="num" style={{ fontSize: 16, fontWeight: 600, userSelect: "all" }}>
          {value}
        </div>
      </div>
      <Button onClick={copy} icon={done ? <CheckOutlined /> : <CopyOutlined />} aria-live="polite">
        {done ? c("copied") : c("copy")}
      </Button>
    </div>
  );
}

export default function PlanPage() {
  const { status } = useOwnerStatus();
  const { c, lang } = useCopy();
  const s = status.settings || {};
  const catalog = status.plans || [];
  const inCatalog = catalog.some((p) => p.code === status.plan_code);
  const meta = describeHistory(status.history || []);
  const cell = (v) => (Number(v) > 0 ? v : c("not_included"));

  return (
    <div className="lb-grid-main">
      <div className="lb-stack">
        <Panel title={c("current_plan")}>
          <div className="lb-plan-hero">
            <Scorebug
              size="header"
              planCode={status.plan_code}
              planName={status.plan_name}
              daysLeft={status.days_left}
              expired={status.expired}
              usage={status.usage.filter((u) => u.limit > 0 && u.key !== "gameTime")}
            />
            <dl className="lb-facts">
              <div>
                <dt>{c("plan_label")}</dt>
                <dd>{status.plan_name || "—"}</dd>
              </div>
              <div>
                <dt>{c("expires_on")}</dt>
                <dd className="num">{fmtDate(status.expires_at, lang)}</dd>
              </div>
              <div>
                <dt>{c("days_left")}</dt>
                <dd className="num">{status.expired ? c("expired_short") : status.days_left}</dd>
              </div>
            </dl>
          </div>
        </Panel>

        <Panel title={c("plans_compare")} bodyStyle={{ overflowX: "auto", paddingTop: 8 }}>
          <table className="lb-table lb-compare">
            <thead>
              <tr>
                <th scope="col" />
                {catalog.map((p) => (
                  <th scope="col" key={p.code} className={p.code === status.plan_code ? "is-current" : ""}>
                    <div className="lb-compare-name">{p.name}</div>
                    <div className="num lb-compare-price">
                      {p.price > 0 ? fmtBaht(p.price) : p.is_trial ? c("trial") : c("free")}
                      <small> {c("per_days", { n: p.duration_days })}</small>
                    </div>
                    {p.code === status.plan_code && <span className="lb-tag lb-tag--live">{c("your_plan")}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURES.map(([key, label]) => (
                <tr key={key}>
                  <th scope="row" className="lb-compare-label">{c(label)}</th>
                  {catalog.map((p) => (
                    <td key={p.code} className={`${p.code === status.plan_code ? "is-current" : ""} ${p.limits[key] ? "" : "is-zero"}`}>
                      {cell(p.limits[key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="lb-plan-cards">
            {catalog.map((p) => (
              <li key={p.code} className={p.code === status.plan_code ? "is-current" : ""}>
                <div className="lb-plan-card-head">
                  <b>{p.name}</b>
                  {p.code === status.plan_code && <span className="lb-tag lb-tag--live">{c("your_plan")}</span>}
                </div>
                <div className="num lb-compare-price">
                  {p.price > 0 ? fmtBaht(p.price) : p.is_trial ? c("trial") : c("free")}
                  <small> {c("per_days", { n: p.duration_days })}</small>
                </div>
                <dl>
                  {FEATURES.map(([key, label]) => (
                    <div key={key} className={Number(p.limits[key]) > 0 ? "" : "is-zero"}>
                      <dt>{c(label)}</dt>
                      <dd className="num">{cell(p.limits[key])}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          {!inCatalog && status.plan_name && (
            <p className="lb-muted" style={{ fontSize: 13, margin: "12px 0 0" }}>
              {c("your_plan")}: {status.plan_name}
            </p>
          )}
        </Panel>

        <Panel title={c("history_title")}>
          {status.history?.length ? (
            <ol className="lb-timeline">
              {status.history.map((h) => (
                <li key={h.id}>
                  <div className="lb-timeline-main">
                    <b>{c(`type_${meta.get(h.id).type}`)}</b>
                    {h.plan_code && <span className="lb-tag">{String(h.plan_code).toUpperCase()}</span>}
                    {meta.get(h.id).days > 0 && <span className="num lb-muted">{c("plus_days", { n: meta.get(h.id).days })}</span>}
                  </div>
                  <div className="lb-timeline-meta num">
                    {fmtDate(h.createdAt, lang)}
                    {h.new_expires_at && (
                      <>
                        {" · "}
                        {c("expires_on")} {fmtDate(h.previous_expires_at, lang)} → {fmtDate(h.new_expires_at, lang)}
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="lb-empty">{c("no_history")}</div>
          )}
        </Panel>
      </div>

      <div className="lb-stack">
        <Panel title={c("how_to_renew")}>
          <p className="lb-preline" style={{ margin: "0 0 16px" }}>
            {s.renewal_instructions || c("renew_steps_default")}
          </p>
          <CopyValue label={c("contact_line")} value={s.contact_line_id} />
          <p className="lb-muted" style={{ fontSize: 13, margin: "16px 0 0" }}>
            {c("renew_hint")}
          </p>
        </Panel>
      </div>
    </div>
  );
}
