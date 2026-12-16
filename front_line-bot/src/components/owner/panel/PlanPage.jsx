import React, { useState } from "react";
import dayjs from "dayjs";
import { Button } from "antd";
import { CheckOutlined, CopyOutlined, DownOutlined, MessageOutlined } from "@ant-design/icons";
import { useOwnerStatus } from "./useOwnerStatus";
import { useCopy } from "../../../ui/copy";
import copyText from "../../../ui/copyText";
import { describeHistory } from "../../../ui/history";
import { clockTone, fmtBaht, fmtDate, fmtNum } from "../../../ui/format";
import { lineUrl } from "../../front/useContactUrl";

const FEATURES = ["promotion", "keyword", "gameTime", "broadcast"];
// Above this many days a bar per day is too thin to read; the same strip is then drawn as two blocks.
const MAX_DAY_BARS = 62;

// What the customer most likely renews with: the plan they have, else the cheapest one that
// holds everything they already set up (a trial, or a plan no longer on sale).
const suggestPlan = (choices, status) => {
  const own = choices.find((p) => p.code === status.plan_code);
  if (own) return own;
  const byPrice = [...choices].sort((a, b) => a.price - b.price);
  return byPrice.find((p) => (status.usage || []).every((u) => u.used <= Number(p.limits[u.key]))) || byPrice[byPrice.length - 1];
};

function CopyButton({ text }) {
  const { c } = useCopy();
  const [state, setState] = useState("idle");
  const copy = async () => {
    setState((await copyText(text)) ? "done" : "failed");
    setTimeout(() => setState("idle"), 1800);
  };
  return (
    <Button onClick={copy} icon={state === "done" ? <CheckOutlined /> : <CopyOutlined />} aria-live="polite">
      {c(state === "done" ? "copied" : state === "failed" ? "copy_failed" : "copy")}
    </Button>
  );
}

// Days left now and the days a renewal adds, one bar a day.
function DayStrip({ left, added, tone }) {
  const { c } = useCopy();
  const blocks = left + added > MAX_DAY_BARS;
  return (
    <>
      <div className={`lb-pl-days tone-${tone} ${blocks ? "is-blocks" : ""}`} aria-hidden="true">
        {blocks ? (
          <>
            {left > 0 && <i style={{ flexGrow: left }} />}
            <i className="is-new" style={{ flexGrow: added }} />
          </>
        ) : (
          Array.from({ length: left + added }, (_, i) => <i key={i} className={i < left ? "" : "is-new"} />)
        )}
      </div>
      <div className="lb-pl-key">
        {left > 0 && <span>{c("pl_key_left", { n: fmtNum(left) })}</span>}
        <span className="is-new">{c("pl_key_added", { n: fmtNum(added) })}</span>
      </div>
    </>
  );
}

function PlanOption({ plan, checked, isOwn, status, onPick }) {
  const { c } = useCopy();
  const has = FEATURES.filter((k) => Number(plan.limits[k]) > 0);
  const lacks = FEATURES.filter((k) => !has.includes(k));
  const daily = Number(plan.limits.broadcastDaily) || 0;
  const used = (status.usage || []).filter((u) => u.used > 0);
  const lost = used.filter((u) => lacks.includes(u.key));
  const over = used.filter((u) => has.includes(u.key) && u.used > Number(plan.limits[u.key]));
  const names = (keys) => keys.map((k) => c(`pl_f_${k}`)).join(" · ");

  return (
    <label className="lb-pl-opt">
      <input type="radio" name="renew-plan" value={plan.code} checked={checked} onChange={() => onPick(plan.code)} />
      <span className="lb-pl-name">
        {plan.name}
        {isOwn && <span className="lb-tag lb-tag--live">{c("your_plan")}</span>}
      </span>
      <span className="lb-pl-price">
        <b className="num">{plan.price > 0 ? fmtBaht(plan.price) : c("free")}</b> {c("per_days", { n: plan.duration_days })}
      </span>
      {has.length > 0 && (
        <ul className="lb-pl-has">
          {has.map((k) => (
            <li key={k}>
              <CheckOutlined aria-hidden="true" />
              <span>
                {c(`pl_f_${k}`)} <b className="num">{fmtNum(plan.limits[k])}</b>
                {k === "gameTime" && ` ${c("pl_per_provider")}`}
                {k === "broadcast" && daily > 0 && ` ${c("pl_daily", { n: daily })}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      {lacks.length > 0 && <span className="lb-pl-lacks">{c("pl_lacks", { list: names(lacks) })}</span>}
      {checked && !isOwn && (lost.length > 0 || over.length > 0) && (
        <span className="lb-pl-warn">
          {lost.length > 0 && <span>{c("pl_warn_lost", { plan: plan.name, list: lost.map((u) => `${c(`pl_f_${u.key}`)} ${u.used}`).join(" · ") })}</span>}
          {over.length > 0 && (
            <span>{c("pl_warn_over", { plan: plan.name, list: over.map((u) => `${c(`pl_f_${u.key}`)} ${u.used}/${plan.limits[u.key]}`).join(" · ") })}</span>
          )}
          {!status.expired && <span>{c("pl_warn_now")}</span>}
        </span>
      )}
    </label>
  );
}

function History({ status }) {
  const { c, lang } = useCopy();
  const list = status.history || [];
  if (!list.length) return null;
  const meta = describeHistory(list);
  const planName = (code) =>
    (status.plans || []).find((p) => p.code === code)?.name || (code === status.plan_code ? status.plan_name : String(code || "").toUpperCase());
  return (
    <details className="lb-panel lb-pl-hist">
      <summary>
        {c("history_title")} <span>{c("pl_hist_count", { n: list.length })}</span>
        <DownOutlined aria-hidden="true" />
      </summary>
      <table>
        <thead>
          <tr>
            <th scope="col">{c("date")}</th>
            <th scope="col">{c("pl_hist_what")}</th>
            <th scope="col">{c("pl_hist_until")}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((h) => {
            const { type, days } = meta.get(h.id);
            return (
              <tr key={h.id}>
                <td className="num">{fmtDate(h.createdAt, lang)}</td>
                <td>
                  {c(`pl_hist_${type}`, { plan: planName(h.plan_code) })}
                  {days > 0 && <em className="num">{c("plus_days", { n: days })}</em>}
                </td>
                <td className="num">{fmtDate(h.new_expires_at, lang)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}

// One question: how do I renew? Where the account stands, then choose, transfer, tell the operator.
export default function PlanPage() {
  const { status } = useOwnerStatus();
  const { c, lang } = useCopy();
  const [picked, setPicked] = useState(null);
  const [sent, setSent] = useState("idle");

  const settings = status.settings || {};
  const own = (p) => p.code === status.plan_code;
  // A trial can't be bought again. The customer's own plan leads the list.
  const choices = (status.plans || []).filter((p) => !p.is_trial).sort((a, b) => own(b) - own(a));
  const plan = choices.find((p) => p.code === picked) || suggestPlan(choices, status);
  const expired = status.expired;
  const left = expired ? 0 : Math.max(0, status.days_left);
  const tone = clockTone(status.days_left, expired);
  // Same rule as the server: from the current expiry while active, from today once expired.
  const until = plan && dayjs(expired || !status.expires_at ? undefined : status.expires_at).add(plan.duration_days, "day");

  const name = status.owner?.name || "";
  const message = plan
    ? c(own(plan) ? "pl_msg_renew" : "pl_msg_change", { name, plan: plan.name, days: plan.duration_days, price: fmtNum(plan.price) })
    : c("pl_msg_plain", { name });
  const lineId = String(settings.contact_line_id || "").trim();
  const lineLink = lineUrl(lineId);
  const pay = String(settings.renewal_instructions || "").trim();
  const step = (n) => <span className="num">{n}</span>;
  const first = choices.length ? 1 : 0;

  const tell = async () => {
    setSent((await copyText(message, { now: true })) ? "done" : "failed");
    setTimeout(() => setSent("idle"), 2400);
  };

  return (
    <div className="lb-pl">
      <section className="lb-panel lb-pl-now" aria-label={c("pl_status")}>
        <div>
          {expired ? (
            <div className="lb-pl-left is-word tone-red">{c("ov_expired")}</div>
          ) : left === 0 ? (
            <div className="lb-pl-left is-word tone-amber">{c("pl_last_day")}</div>
          ) : (
            <div className={`lb-pl-left tone-${tone}`}>
              {c("pl_left_before")} <b className="num">{fmtNum(left)}</b> {c("pl_left_after")}
            </div>
          )}
          <p className="lb-pl-sub">
            {c("plan_label")} <b>{status.plan_name || "—"}</b> {c(expired ? "pl_ended_on" : "pl_works_until")}{" "}
            <b className="num">{fmtDate(status.expires_at, lang)}</b>
          </p>
          {expired && <p className="lb-pl-note">{c("pl_expired_effect")}</p>}
        </div>
        {plan && (
          <div>
            <p className="lb-pl-next" aria-live="polite">
              {c(own(plan) ? "pl_next_renew" : "pl_next_change")} <b>{plan.name}</b> {c("pl_next_until")}{" "}
              <b className="num">{fmtDate(until, lang)}</b>
            </p>
            <DayStrip left={left} added={plan.duration_days} tone={tone} />
            <p className="lb-pl-note">{c(expired ? "pl_rule_expired" : "pl_rule_active")}</p>
          </div>
        )}
      </section>

      <div className="lb-pl-do">
        {plan && (
          <section className="lb-panel lb-pl-pick">
            <h2 className="lb-pl-step" id="pl-pick">
              {step(1)}
              {c("pl_step_plan")}
            </h2>
            <div role="radiogroup" aria-labelledby="pl-pick">
              {choices.map((p) => (
                <PlanOption key={p.code} plan={p} checked={p.code === plan.code} isOwn={own(p)} status={status} onPick={setPicked} />
              ))}
            </div>
          </section>
        )}

        <div className="lb-panel lb-pl-pay">
          <section>
            <h2 className="lb-pl-step">
              {step(first + 1)}
              {c("pl_step_pay")}
            </h2>
            {plan && plan.price > 0 && (
              <div className="lb-pl-amount">
                <span>{c("pl_amount")}</span>
                <b className="num">{fmtBaht(plan.price)}</b>
              </div>
            )}
            <div className="lb-pl-to">
              <div>
                <span>{c("renewal_instructions")}</span>
                <p className={pay ? "" : "is-empty"}>{pay || c("renew_steps_default")}</p>
              </div>
              {pay && <CopyButton text={pay} />}
            </div>
          </section>
          <section>
            <h2 className="lb-pl-step">
              {step(first + 2)}
              {c("pl_step_tell")}
            </h2>
            <p className="lb-pl-msg">{message}</p>
            <Button
              type="primary"
              size="large"
              block
              icon={sent === "done" ? <CheckOutlined /> : <MessageOutlined />}
              onClick={tell}
              {...(lineLink ? { href: lineLink, target: "_blank", rel: "noreferrer" } : {})}
            >
              <span aria-live="polite">
                {c(sent === "done" ? "pl_tell_done" : sent === "failed" ? "copy_failed" : lineLink ? "pl_tell" : "pl_tell_copy")}
              </span>
            </Button>
            <p className="lb-pl-note">
              {lineId && !/^https?:|^(lin\.ee|line\.me)\//i.test(lineId) && (
                <>
                  {c("contact_line")} <b>{lineId}</b> ·{" "}
                </>
              )}
              {c("pl_after_pay")}
            </p>
          </section>
        </div>
      </div>

      <History status={status} />
    </div>
  );
}
