import React, { useRef, useState } from "react";
import dayjs from "dayjs";
import { CheckOutlined, DownOutlined, ExclamationCircleOutlined, MessageOutlined, MobileOutlined } from "@ant-design/icons";
import { useOwnerStatus } from "./useOwnerStatus";
import { useCopy } from "../../../ui/copy";
import { PlanOverflow, planOverflow } from "../../../ui/overPlan";
import { describeHistory } from "../../../ui/history";
import { fmtBaht, fmtDate, fmtNum } from "../../../ui/format";
import { lineUrl } from "../../front/useContactUrl";
import PlanPhone from "./PlanPhone";
import { SAMPLE_COUNT, SampleArt } from "./samplePromos";
import "./plan.css";

// The rows of the board, in the order that sells: what members meet first on top.
const ROWS = ["bonus", "promotion", "gameTime", "keyword", "broadcast", "daily"];
const FEATURES = ["promotion", "keyword", "gameTime", "broadcast"];
const limitOf = (limits, row) => Number(limits[row === "daily" ? "broadcastDaily" : row]) || 0;

// "*x*" in the copy marks the words to stress.
const rich = (text, className) =>
  text.split("*").map((part, i) =>
    i % 2 ? (
      <b key={i} className={className}>
        {part}
      </b>
    ) : (
      part
    )
  );

/**
 * Where the customer stands among the plans on sale (cheapest first), and which one to light up first.
 *   own     their plan when it is still sold; a trial or a withdrawn plan is not
 *   target  the plan the headline speaks for: the cheapest bigger one that holds what they already made
 */
function advise(choices, status) {
  const at = choices.findIndex((p) => p.code === status.plan_code);
  const own = at >= 0 ? choices[at] : null;
  const biggest = choices[choices.length - 1];
  const fits = (p) => planOverflow(status.usage, p.limits).fits;
  const { have } = planOverflow(status.usage, {});
  const used = Object.values(have).some((n) => n > 0);
  const fitting = used ? choices.find(fits) : null;

  if (!own) {
    const full = choices.find((p) => FEATURES.every((k) => limitOf(p.limits, k) > 0)) || choices[0];
    const target = used ? fitting || biggest : full;
    return { own, used, fitting, target, pick: target };
  }
  const above = choices.slice(at + 1);
  const target = (used ? above.find(fits) : above[0]) || above[above.length - 1] || null;
  // Content that fits stays on its plan; a full or still empty account sees the next one up.
  const pick = used && fits(own) ? own : target || own;
  return { own, used, fitting, target, pick };
}

function Headline({ status, advice }) {
  const { c, lang } = useCopy();
  const { own, target } = advice;
  const date = fmtDate(status.expires_at, lang);
  const name = status.plan_name || "—";
  const left = status.days_left;
  const keep = left > 0 ? rich(c("pl_s_keep", { n: fmtNum(left), date }), "num") : c("pl_s_keep_today", { plan: name });
  const say = (title, sub) => (
    <div className="lb-pl-head">
      <h2>{title}</h2>
      <p>{sub}</p>
    </div>
  );

  if (status.expired) return say(c("pl_h_expired"), rich(c("pl_s_expired", { plan: name, date }), "num"));
  if (!own) return say(c("pl_h_keep"), keep);
  if (!target) return say(c("pl_h_max"), keep);

  const names = { plan: target.name, own: own.name };
  const perDay = Math.round(target.price / (target.duration_days || 1) - own.price / (own.duration_days || 1));
  const price = perDay > 0 && (
    <>
      {" "}
      {c("pl_s_from", names)} <span className="lb-nowrap">{rich(c("pl_s_perday", { n: fmtNum(perDay) }), "num")}</span>
    </>
  );
  // "at least N times" only when every limit really is.
  const ratios = ROWS.filter((k) => k !== "bonus").map((k) => limitOf(target.limits, k) / limitOf(own.limits, k));
  const times = Math.floor(Math.min(...ratios.map((r) => (Number.isFinite(r) ? r : 0))));
  const { have, lim, lost, over } = planOverflow(status.usage, own.limits);
  const holds = planOverflow(status.usage, target.limits).fits;
  const more = times > 1 ? c("pl_s_times", { ...names, n: times }) : c("pl_s_bigger", names);

  const short = lost[0] || over[0];
  if (short) {
    const title = c(`pl_h_${lost.length ? "off" : "over"}_${short}`, { used: fmtNum(have[short]), limit: fmtNum(lim(short)), plan: own.name });
    const all = short === "promotion" ? "pl_s_all" : "pl_s_fits";
    const sub = !holds ? more : times > 1 ? c(`${all}_times`, { ...names, n: times }) : c(all, names);
    return say(rich(title), <>{sub}{price}</>);
  }
  const gained = FEATURES.filter((k) => !limitOf(own.limits, k) && limitOf(target.limits, k));
  const from = limitOf(own.limits, "promotion");
  const to = limitOf(target.limits, "promotion");
  const title = !from && to ? c("pl_h_start") : to > from ? c("pl_h_more", { n: fmtNum(to), own: fmtNum(from) }) : c("pl_h_next", names);
  const sub = gained.length ? c("pl_s_start", { ...names, list: gained.map((k) => c(`pl_f_${k}`)).join(" · ") }) : more;
  return say(title, <>{sub}{price}</>);
}

// The plans side by side. The picked column is lit and runs down into the bar that pays for it.
function Board({ choices, plan, advice, status, row, onPick, onRow }) {
  const { c } = useCopy();
  const { have } = planOverflow(status.usage, {});
  const promos = limitOf(plan.limits, "promotion");
  const slots = Math.min(SAMPLE_COUNT, Math.max(...choices.map((p) => limitOf(p.limits, "promotion"))));
  const { own, used, fitting } = advice;
  const rowName = (k) => c(k === "gameTime" || k === "broadcast" ? `pl_n_${k}` : `pl_f_${k}`);

  const cell = (p, k) => {
    if (k === "bonus") {
      return (
        <>
          <CheckOutlined aria-hidden="true" />
          <span className="lb-visually-hidden">{c("pl_has")}</span>
        </>
      );
    }
    const n = limitOf(p.limits, k);
    if (!n) return <span className="lb-pl-no">{c("pl_none")}</span>;
    const gain = own && p === plan ? n - limitOf(own.limits, k) : 0;
    return (
      <>
        <b className="num">{fmtNum(n)}</b>
        {have[k] > n ? <em className="is-short">{c("pl_short", { n: fmtNum(have[k] - n) })}</em> : gain > 0 && <em className="num">+{fmtNum(gain)}</em>}
      </>
    );
  };

  return (
    <div className={`lb-pl-grid${choices.length > 3 ? " is-many" : ""}`} style={{ "--plans": choices.length }} role="radiogroup" aria-label={c("pl_pick")}>
      <div className="lb-pl-corner">
        {slots > 0 && (
          <>
            <p>{rich(c(promos ? "pl_sample_n" : "pl_sample_0", { plan: plan.name, n: fmtNum(promos) }))}</p>
            <ul aria-hidden="true">
              {Array.from({ length: slots }, (_, i) => (
                <li key={i} className={i < promos ? "" : "is-off"}>
                  <SampleArt index={i} thumb />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {choices.map((p) => (
        <label key={p.code} className={`lb-pl-plan${p === plan ? " is-pick" : ""}`}>
          <input type="radio" name="renew-plan" value={p.code} checked={p === plan} onChange={() => onPick(p.code)} />
          <span className="lb-pl-name">
            <i aria-hidden="true" />
            <span>{p.name}</span>
          </span>
          <span className="lb-pl-price num">{p.price > 0 ? fmtBaht(p.price) : c("free")}</span>
          <span className="lb-pl-per">{c("pl_days", { n: fmtNum(p.duration_days) })}</span>
          {p === own ? <span className="lb-pl-tag">{c("your_plan")}</span> : used && p === fitting && <span className="lb-pl-tag">{c("pl_fits")}</span>}
        </label>
      ))}
      {ROWS.map((k) => (
        <React.Fragment key={k}>
          <button type="button" className={`lb-pl-what${k === row ? " is-row" : ""}`} aria-pressed={k === row} onClick={() => onRow(k)}>
            <span>
              <strong>{rowName(k)}</strong>
              <span>{c(`pl_d_${k}`)}</span>
            </span>
            <MobileOutlined aria-hidden="true" />
          </button>
          {choices.map((p) => (
            // The radio above is the control; a click anywhere in its column is a shortcut to it.
            <div key={p.code} className={`lb-pl-cell${p === plan ? " is-pick" : ""}${k === row ? " is-row" : ""}`} onClick={() => onPick(p.code)}>
              <span className="lb-visually-hidden">{p.name}: </span>
              {cell(p, k)}
            </div>
          ))}
        </React.Fragment>
      ))}
    </div>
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

// One question: which plan, and how do I get it? Pick a column, see it in LINE, message the operator.
export default function PlanPage() {
  const { status } = useOwnerStatus();
  const { c, lang } = useCopy();
  const [picked, setPicked] = useState(null);
  const [row, setRow] = useState("promotion");
  const [moving, setMoving] = useState(false);
  const phone = useRef(null);

  const settings = status.settings || {};
  const expired = status.expired;
  // A trial can't be bought again.
  const choices = (status.plans || []).filter((p) => !p.is_trial).sort((a, b) => a.price - b.price);
  const advice = choices.length ? advise(choices, status) : null;
  const plan = choices.find((p) => p.code === picked) || advice?.pick;
  const own = advice?.own;
  const left = expired ? 0 : Math.max(0, status.days_left);
  // Same rule as the server: from the current expiry while active, from today once expired.
  const until = plan && dayjs(expired || !status.expires_at ? undefined : status.expires_at).add(plan.duration_days, "day");

  const act = !plan || plan === own ? "renew" : expired || !own ? "start" : plan.price > own.price ? "upgrade" : "change";
  const extra = expired ? c("pl_x_expired") : left > 0 ? c(act === "renew" ? "pl_x_renew" : "pl_x_change", { n: fmtNum(left), plan: plan?.name }) : "";
  const lineLink = lineUrl(settings.contact_line_id);
  const pay = String(settings.renewal_instructions || "").trim() || c("renew_steps_default");

  const pick = (code) => {
    setMoving(true);
    setPicked(code);
  };
  const show = (next) => {
    setMoving(true);
    setRow(next);
    // One column wide, the phone is below the board: bring it into view.
    if (window.matchMedia("(max-width: 1180px)").matches) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      phone.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    }
  };

  return (
    <div className="lb-pl">
      <section className={`lb-pl-stage${plan ? "" : " is-bare"}`} aria-label={c("plan_title")}>
        {plan && (
          <>
            <div className="lb-pl-board">
              <Headline status={status} advice={advice} />
              <Board choices={choices} plan={plan} advice={advice} status={status} row={row} onPick={pick} onRow={show} />
            </div>
            <div className="lb-pl-phone" ref={phone}>
              <PlanPhone owner={status.owner} row={row} limit={limitOf(plan.limits, row)} promos={limitOf(plan.limits, "promotion")} planName={plan.name} moving={moving} />
            </div>
            {!planOverflow(status.usage, plan.limits).fits && (
              <div className="lb-pl-over">
                <ExclamationCircleOutlined aria-hidden="true" />
                <PlanOverflow usage={status.usage} limits={plan.limits} planName={plan.name} />
              </div>
            )}
          </>
        )}
        <div className="lb-pl-pay">
          <div className="lb-pl-deal" aria-live="polite">
            {plan ? (
              <>
                <h3>{c(`pl_do_${act}`, { plan: plan.name })}</h3>
                <p>
                  {rich(c("pl_until", { date: fmtDate(until, lang) }), "num")} {extra && <span>{extra}</span>}
                </p>
              </>
            ) : (
              <h3>{c("how_to_renew")}</h3>
            )}
          </div>
          <div className="lb-pl-sum">
            {plan && <b className="num">{plan.price > 0 ? fmtBaht(plan.price) : c("free")}</b>}
            <p>{pay}</p>
          </div>
          {lineLink && (
            <a className="lb-pl-go" href={lineLink} target="_blank" rel="noreferrer">
              <MessageOutlined aria-hidden="true" />
              {c(`pl_go_${act}`)}
            </a>
          )}
        </div>
      </section>

      <History status={status} />
    </div>
  );
}
