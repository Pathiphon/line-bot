import React from "react";
import { limitTone } from "./format";
import { isExpired } from "../config/owner/subscriptionLimits";

/**
 * Toolbar for feature screens: an optional limit meter chip ("โปรโมชั่น 4 / 10"),
 * an optional one-line hint, and actions on the right.
 *
 *   <PageToolbar meter={{ label: "โปรโมชั่น", used: 4, limit: 10 }} hint="..." >
 *     <Button type="primary" icon={<PlusOutlined />}>เพิ่มโปรโมชั่น</Button>
 *   </PageToolbar>
 */
export default function PageToolbar({ meter, hint, children }) {
  const tone = meter ? limitTone(meter.used, meter.limit) : null;
  return (
    <div className="lb-ptool">
      <div className="lb-ptool-left">
        {meter && (
          <span className={`lb-ptool-meter tone-${tone}`}>
            <span>{meter.label}</span>
            <b className="num">
              {meter.used} / {meter.limit}
            </b>
          </span>
        )}
        {hint && <span className="lb-ptool-hint">{hint}</span>}
      </div>
      {children && <div className="lb-ptool-actions">{children}</div>}
    </div>
  );
}

// Owner screens: true while the plan has expired (the panel is read-only; the server refuses writes).
export const readOnly = () => isExpired();
