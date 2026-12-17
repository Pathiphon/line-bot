import React, { useCallback, useEffect, useRef, useState } from "react";
import { Button, Drawer } from "antd";
import { EditOutlined, ExportOutlined } from "@ant-design/icons";
import apiauth from "../../../config/apiauth";
import configapi from "../../../config/configapi";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import Scorebug from "../../../ui/Scorebug";
import PlanSummary from "../../../ui/PlanSummary";
import { Sk } from "../../../ui/Skeleton";
import { ActivityChart, ActivityStrip, ActivityViewSwitch, useActivity } from "../../../ui/BotActivity";
import { openCustomerTab } from "../../../config/owner/actAs";

const isDisabled = (o) => Number(o.status) !== 0;

// Opening a customer's own panel: the tab opens on the click, then follows the API's answer.
export const useOpenPanel = () => {
  const { c } = useCopy();
  const [busyId, setBusyId] = useState(null);
  const [errorId, setErrorId] = useState(null);
  const open = async (customer) => {
    setErrorId(null);
    setBusyId(customer.id);
    const tab = openCustomerTab();
    try {
      const res = await apiauth.post(`api/subscription/customers/${customer.id}/act-as`);
      tab.go(res.data);
    } catch (e) {
      tab.cancel();
      setErrorId(customer.id);
    }
    setBusyId(null);
  };
  return { open, busyId, errorId, errorText: c("actas_failed") };
};

/**
 * One customer at a glance for the operator: what the bot answered over 14 days, the plan and its limits,
 * and the ways to act (open their panel, renew, edit the account).
 */
export default function CustomerDrawer({ customer, open, onClose, onRenew, onEdit, panel }) {
  const { c } = useCopy();
  const [detail, setDetail] = useState(null);
  const [failed, setFailed] = useState(false);
  const act = useActivity(detail?.daily);

  const latest = useRef(0); // only the customer opened last may fill the drawer
  const load = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const { data } = await apiauth.get(`api/subscription/customers/${customer.id}`);
      if (turn !== latest.current) return;
      setDetail(data);
      setFailed(false);
    } catch {
      if (turn === latest.current) setFailed(true);
    }
  }, [customer]);
  useEffect(() => {
    if (!open || !customer) return;
    setDetail(null);
    setFailed(false);
    load();
  }, [open, customer, load]);

  if (!customer) return null;
  const disabled = isDisabled(customer);

  return (
    <Drawer open={open} onClose={onClose} width="min(680px, 100vw)" title={c("cust_detail_title")} destroyOnClose>
      <div className="lb-app lb-drawer lb-cust">
        <div className="lb-cust-who">
          <div className="lb-avatar lb-avatar--lg" aria-hidden="true">
            {customer.img_icon ? <img src={`${configapi.API_SERVER}${customer.img_icon}`} alt="" /> : (customer.name || "?").slice(0, 1)}
          </div>
          <div className="lb-cust-name">
            <b>{customer.name}</b>
            <span className="lb-muted">{customer.username}</span>
          </div>
          <Scorebug
            size="chip"
            className="lb-cust-bug"
            planCode={customer.plan_code}
            planName={customer.plan_name}
            daysLeft={customer.days_left}
            expired={customer.expired}
            usage={(customer.usage || []).filter((u) => u.limit > 0)}
          />
        </div>

        <div className="lb-cust-actions">
          <Button type="primary" icon={<ExportOutlined />} disabled={disabled} loading={panel.busyId === customer.id} onClick={() => panel.open(customer)}>
            {c("actas_open")}
          </Button>
          <Button onClick={() => onRenew(customer)}>{c("renew")}</Button>
          <Button icon={<EditOutlined />} onClick={() => onEdit(customer.id)}>
            {c("cust_edit_account")}
          </Button>
        </div>
        <p className={`lb-cust-hint ${panel.errorId === customer.id ? "is-error" : ""}`} role={panel.errorId === customer.id ? "alert" : undefined}>
          {panel.errorId === customer.id ? panel.errorText : disabled ? c("actas_disabled") : c("actas_hint")}
        </p>

        {failed ? (
          <LoadFail title={c("cu_detail_fail")} onRetry={load} />
        ) : !detail ? (
          <div className="lb-cust-loading">
            <Sk h={128} />
            <Sk h={260} />
          </div>
        ) : (
          <>
            <section className="lb-cust-section" aria-labelledby="cust-act">
              <div className="lb-cust-head">
                <h3 id="cust-act">{c("usage_title")}</h3>
                <ActivityViewSwitch act={act} />
              </div>
              {act.hasUsage && <ActivityStrip act={act} />}
              <div className="lb-cust-chart">
                <ActivityChart act={act} />
              </div>
            </section>
            <section className="lb-cust-section" aria-labelledby="cust-plan">
              <div className="lb-cust-head">
                <h3 id="cust-plan">{c("ov_plan_title", { plan: detail.plan_name || "" })}</h3>
                {detail.plan && <span className="lb-muted">{c("ov_plan_cycle", { n: detail.plan.duration_days })}</span>}
              </div>
              <PlanSummary status={detail} />
            </section>
          </>
        )}
      </div>
    </Drawer>
  );
}
