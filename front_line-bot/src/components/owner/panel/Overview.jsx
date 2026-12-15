import React from "react";
import { Link } from "react-router-dom";
import { Button } from "antd";
import { useOwnerStatus } from "./useOwnerStatus";
import { useCopy } from "../../../ui/copy";
import { Panel } from "../../../ui/AppShell";
import PlanSummary from "../../../ui/PlanSummary";
import { ActivityChart, ActivityStrip, ActivityViewSwitch, useActivity } from "../../../ui/BotActivity";

export default function Overview() {
  const { status } = useOwnerStatus();
  const { c } = useCopy();
  const act = useActivity(status.daily);

  return (
    <div className="lb-grid-main">
      <div className="lb-stack">
        <section aria-label={c("today_activity")}>
          <ActivityStrip act={act} />
        </section>
        <Panel title={c("usage_title")} sub={c("usage_note")} extra={<ActivityViewSwitch act={act} />}>
          <ActivityChart act={act} />
        </Panel>
      </div>

      <div className="lb-stack">
        <Panel
          title={c("ov_plan_title", { plan: status.plan_name || "" })}
          sub={status.plan ? c("ov_plan_cycle", { n: status.plan.duration_days }) : null}
        >
          <PlanSummary status={status} plans={status.plans || []} />
          <Link to="/login/plan">
            <Button type="primary" block size="large" style={{ marginTop: 22 }}>
              {c("see_plan")}
            </Button>
          </Link>
          <p className="lb-muted" style={{ fontSize: 13, margin: "10px 0 0" }}>
            {c("renew_hint")}
          </p>
        </Panel>
      </div>
    </div>
  );
}
