import React from "react";
import { Link } from "react-router-dom";
import { Button } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { useCopy } from "../../../ui/copy";

export default function LockedFeature({ planName }) {
  const { c } = useCopy();
  return (
    <div className="lb-panel lb-locked">
      <LockOutlined style={{ fontSize: 28, color: "var(--ink-400)" }} aria-hidden="true" />
      <h2>{c("locked_title", { plan: planName || "" })}</h2>
      <p>{c("locked_body")}</p>
      <Link to="/login/plan">
        <Button type="primary" size="large">
          {c("see_plan")}
        </Button>
      </Link>
    </div>
  );
}
