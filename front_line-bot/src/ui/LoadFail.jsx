import React, { useState } from "react";
import { Button } from "antd";
import { ExclamationCircleOutlined, ReloadOutlined } from "@ant-design/icons";
import { useCopy } from "./copy";

// Shown in place of what could not be loaded, so a failed load never looks like an empty list.
// onRetry may return a promise: the button then waits for it.
export default function LoadFail({ title, note, onRetry }) {
  const { c } = useCopy();
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    await onRetry();
    setBusy(false);
  };
  return (
    <div className="lb-fail" role="alert">
      <ExclamationCircleOutlined aria-hidden="true" />
      <b>{title || c("lf_title")}</b>
      {note && <p>{note}</p>}
      <Button icon={<ReloadOutlined />} loading={busy} onClick={retry}>
        {c("retry")}
      </Button>
    </div>
  );
}
