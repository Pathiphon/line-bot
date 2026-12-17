import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Checkbox, DatePicker, Drawer, Input, InputNumber, Radio, Segmented } from "antd";
import dayjs from "dayjs";
import apiauth from "../../../config/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import useSave, { saveProblem } from "../../../ui/useSave";
import Scorebug from "../../../ui/Scorebug";
import { PlanOverflow } from "../../../ui/overPlan";
import { fmtBaht, fmtDate } from "../../../ui/format";
import { describeHistory } from "../../../ui/history";

// Mirrors the server rule: extend from the current expiry while active, from today once expired.
const extendFrom = (expiresAt) => {
  const today = dayjs().startOf("day");
  if (!expiresAt) return today;
  const exp = dayjs(expiresAt).startOf("day");
  return exp.isBefore(today) ? today : exp;
};

/**
 * One drawer, two explicit modes. "renew" records a payment and adds days (optionally switching plan);
 * "adjust" sets the expiry by hand. The footer action always matches the visible mode.
 */
export default function RenewDrawer({ customer, plans, open, onClose, onSaved }) {
  const { c, lang } = useCopy();
  const choices = useMemo(() => {
    const active = plans.filter((p) => p.is_active || p.code === customer?.plan_code);
    return active.length ? active : plans;
  }, [plans, customer]);

  const [mode, setMode] = useState("renew");
  const [code, setCode] = useState("");
  const [length, setLength] = useState(30);
  const [custom, setCustom] = useState(null);
  const [planOnly, setPlanOnly] = useState(false);
  const [amount, setAmount] = useState(null);
  const [note, setNote] = useState("");
  const [busy, hold] = useSave();
  const [error, setError] = useState("");
  const [adjustDate, setAdjustDate] = useState(null);
  const [adjustNote, setAdjustNote] = useState("");
  const [history, setHistory] = useState([]);
  const [historyFailed, setHistoryFailed] = useState(false);

  const latest = useRef(0); // only the customer opened last may fill the history
  const loadHistory = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const { data } = await apiauth.get(`api/subscription/customers/${customer.id}`);
      if (turn !== latest.current) return;
      setHistory(data.history || []);
      setHistoryFailed(false);
    } catch {
      if (turn === latest.current) setHistoryFailed(true);
    }
  }, [customer]);

  const plan = choices.find((p) => p.code === code);

  useEffect(() => {
    if (!open || !customer) return;
    const current = plans.find((p) => p.code === customer.plan_code && p.is_active);
    // A trial customer who pays is upgrading, so start on the first paid plan.
    const start = (current && !current.is_trial ? current : null) || choices.find((p) => !p.is_trial) || choices[0];
    setMode("renew");
    setCode(start ? start.code : "");
    setLength(start ? start.duration_days || 30 : 30);
    setCustom(null);
    setPlanOnly(false);
    setAmount(start ? start.price : null);
    setNote("");
    setError("");
    setAdjustDate(customer.expires_at ? dayjs(customer.expires_at) : null);
    setAdjustNote("");
    setHistory([]);
    setHistoryFailed(false);
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customer]);

  const planChanged = !!(customer && code && code !== customer.plan_code);

  const pickPlan = (next) => {
    setCode(next);
    const p = choices.find((x) => x.code === next);
    if (p) {
      setAmount(p.price);
      if (length !== "custom") setLength(p.duration_days || 30);
    }
    if (next === customer?.plan_code) setPlanOnly(false);
  };

  const onlySwitch = planChanged && planOnly;
  const days = onlySwitch ? 0 : length === "custom" ? Number(custom) || 0 : Number(length) || 0;
  const from = extendFrom(customer?.expires_at);
  const nextExpiry = from.add(days, "day");
  const canRenew = code && (days > 0 || onlySwitch) && days <= 3660;

  const lengthOptions = useMemo(() => {
    const base = [plan?.duration_days || 30, 30, 90, 180, 365]
      .filter((v, i, a) => v > 0 && a.indexOf(v) === i)
      .sort((a, b) => a - b);
    return [...base.map((d) => ({ value: d, label: `${d} ${c("days")}` })), { value: "custom", label: c("custom") }];
  }, [plan, c]);

  const run = (request, okText) =>
    hold(async () => {
      setError("");
      try {
        await request();
      } catch (err) {
        setError(err.response?.data?.message || saveProblem(c, err));
        return;
      }
      OpenNotification({ message: okText, type: 1 });
      onSaved();
    });

  const save = () =>
    mode === "renew"
      ? run(
          () =>
            apiauth.post("api/subscription/renew", {
              ownerId: customer.id,
              plan_code: code,
              days,
              amount: onlySwitch || amount === null || amount === undefined ? "" : amount,
              note,
            }),
          c("renew_saved")
        )
      : run(
          () =>
            apiauth.post("api/subscription/adjust", {
              ownerId: customer.id,
              expires_at: adjustDate.format("YYYY-MM-DD"),
              note: adjustNote,
            }),
          c("saved")
        );

  if (!customer) return null;
  const meta = describeHistory(history);

  return (
    <Drawer
      open={open}
      onClose={() => !busy && onClose()}
      width="min(480px, 100vw)"
      title={c("renew_title")}
      destroyOnClose
      footer={
        <div className="lb-drawer-foot">
          <Button disabled={busy} onClick={onClose}>{c("cancel")}</Button>
          <Button
            type="primary"
            onClick={save}
            loading={busy}
            disabled={mode === "renew" ? !canRenew : !adjustDate}
          >
            {mode === "renew" ? c("renew_confirm") : c("adjust_save")}
          </Button>
        </div>
      }
    >
      <div className="lb-app lb-drawer">
        <div className="lb-drawer-who">
          <b>{customer.name}</b>
          <span className="lb-muted">{customer.username}</span>
          <Scorebug
            size="row"
            planCode={customer.plan_code}
            planName={customer.plan_name}
            daysLeft={customer.days_left}
            expired={customer.expired}
            note={fmtDate(customer.expires_at, lang)}
          />
        </div>

        <Segmented
          block
          value={mode}
          onChange={(v) => {
            setMode(v);
            setError("");
          }}
          options={[
            { value: "renew", label: c("mode_renew") },
            { value: "adjust", label: c("mode_adjust") },
          ]}
          style={{ marginBottom: 18 }}
        />

        {error && (
          <div className="lb-auth-error" role="alert">
            {error}
          </div>
        )}

        {mode === "renew" ? (
          <>
            <fieldset className="lb-fieldset">
              <legend>{c("renew_plan")}</legend>
              <Radio.Group value={code} onChange={(e) => pickPlan(e.target.value)} className="lb-plan-choices">
                {choices.map((p) => (
                  <Radio key={p.code} value={p.code}>
                    <span className="lb-plan-choice">
                      <b>{p.name}</b>
                      <span className="num lb-muted">
                        {p.price > 0 ? fmtBaht(p.price) : c("free")} {c("per_days", { n: p.duration_days })}
                      </span>
                    </span>
                  </Radio>
                ))}
              </Radio.Group>
              {planChanged && plan && (
                <PlanOverflow
                  usage={customer.usage}
                  planName={plan.name}
                  limits={{
                    promotion: plan.limit_promotion,
                    keyword: plan.limit_keyword,
                    gameTime: plan.limit_game_time,
                    broadcast: plan.limit_broadcast,
                    broadcastDaily: plan.limit_broadcast_daily,
                  }}
                />
              )}
              {planChanged && (
                <Checkbox checked={planOnly} onChange={(e) => setPlanOnly(e.target.checked)} style={{ marginTop: 10 }}>
                  {c("renew_change_only")}
                </Checkbox>
              )}
            </fieldset>

            {!onlySwitch && (
              <fieldset className="lb-fieldset">
                <legend>{c("renew_length")}</legend>
                <Segmented block options={lengthOptions} value={length} onChange={setLength} />
                {length === "custom" && (
                  <InputNumber
                    min={1}
                    max={3660}
                    value={custom}
                    onChange={setCustom}
                    addonAfter={c("days")}
                    style={{ width: "100%", marginTop: 10 }}
                    autoFocus
                  />
                )}
              </fieldset>
            )}

            <div className="lb-preview" aria-live="polite">
              <div>
                <span>{c("renew_from")}</span>
                <b className="num">{fmtDate(from, lang)}</b>
              </div>
              <div>
                <span>{c("renew_new_expiry")}</span>
                <b className="num">{fmtDate(onlySwitch ? customer.expires_at : nextExpiry, lang)}</b>
              </div>
              {days > 0 && <div className="lb-preview-days num">{c("plus_days", { n: days })}</div>}
            </div>

            {!onlySwitch && (
              <label className="lb-field">
                <span>{c("renew_amount")}</span>
                <InputNumber min={0} value={amount} onChange={setAmount} style={{ width: "100%" }} />
              </label>
            )}
            <label className="lb-field">
              <span>{c("renew_note")}</span>
              <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={180} placeholder={c("renew_note_ph")} />
            </label>
          </>
        ) : (
          <>
            <label className="lb-field">
              <span>{c("renew_new_expiry")}</span>
              <DatePicker value={adjustDate} onChange={setAdjustDate} style={{ width: "100%" }} format="DD/MM/YYYY" allowClear={false} />
            </label>
            <label className="lb-field">
              <span>{c("renew_note")}</span>
              <Input value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} maxLength={180} />
            </label>
            <p className="lb-hint">{c("adjust_hint")}</p>
          </>
        )}

        {historyFailed && <LoadFail title={c("hs_load_fail")} onRetry={loadHistory} />}
        {history.length > 0 && (
          <div className="lb-drawer-history">
            <h3>{c("history_title")}</h3>
            <ol className="lb-timeline">
              {history.slice(0, 5).map((h) => (
                <li key={h.id}>
                  <div className="lb-timeline-main">
                    <b>{c(`type_${meta.get(h.id).type}`)}</b>
                    {h.plan_code && <span className="lb-tag">{String(h.plan_code).toUpperCase()}</span>}
                    {meta.get(h.id).days > 0 && <span className="num lb-muted">{c("plus_days", { n: meta.get(h.id).days })}</span>}
                    {h.amount > 0 && <span className="num lb-muted">{fmtBaht(h.amount)}</span>}
                  </div>
                  <div className="lb-timeline-meta num">
                    {fmtDate(h.createdAt, lang)} · {fmtDate(h.previous_expires_at, lang)} → {fmtDate(h.new_expires_at, lang)}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Drawer>
  );
}
