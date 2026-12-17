import React, { useState, useEffect, useCallback } from "react";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useTranslation } from "react-i18next";
import { Tabs, Button } from "antd";
import TabSent from "./Tab_sent";
import DailyPanel from "./DailyPanel";
import BroadcastStrip from "./BroadcastStrip";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import { PlusOutlined } from "@ant-design/icons";
import { useNavigate, useParams } from "react-router-dom";
import PageToolbar, { readOnly } from "../../../ui/PageToolbar";
import { OverPlanNote } from "../../../ui/overPlan";
import "./broadcast.css";

const TAB_OF_PATH = { sent: "0", failed: "2", pending: "1" };
const PATH_OF_TAB = { 0: "sent", 2: "failed", 1: "pending" };

export default function Broadcast() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "th";
  const { c } = useCopy();
  const navigate = useNavigate();
  const { tabstatus } = useParams();
  const [status, setStatus] = useState(TAB_OF_PATH[tabstatus] || "1");
  const [summary, setSummary] = useState(null); // { pending, sent, failed, daily, total, quota }
  const [daily, setDaily] = useState([]);
  const [pending, setPending] = useState([]); // one-time broadcasts waiting, soonest first
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Slots in use: scheduled and daily broadcasts. Sent history takes none.
  const used = summary?.quota?.used ?? 0;
  const limit = summary?.quota?.limit ?? 0;

  // Waiting broadcasts the plan will not send. An expired plan has its own banner on every page, and a
  // deleted keyword is not about the plan.
  const held = [...daily, ...pending].filter((r) => r.blocked && !["PLAN_EXPIRED", "KEYWORD_GONE"].includes(r.blocked)).length;

  const typeLabel = useCallback(
    (type) =>
      ({ text: t("text"), image: t("image"), gameTime: t("set_game"), gameSet: t("gs_type_label"), promotion: t("promotion"), keyword: t("bc_type_keyword") })[type] || type || "—",
    [t],
  );

  const loadOverview = useCallback(async () => {
    try {
      const [sum, day, wait] = await Promise.all([
        apiauth.get(`api/broadcast/summary`),
        apiauth.get(`api/broadcast/daily`),
        apiauth.get(`api/broadcast/history/1`),
      ]);
      setSummary(sum.data);
      setDaily(day.data || []);
      setPending(wait.data || []);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  // A refresh that fails keeps the numbers on screen and says so; the first load has none to keep.
  useEffect(() => {
    if (failed && summary) OpenNotification({ message: c("bc_load_fail"), type: 4 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // A change anywhere (delete, pause, new run) refreshes the counts, the daily list and the open tab.
  const refresh = useCallback(() => {
    loadOverview();
    setReloadKey((k) => k + 1);
  }, [loadOverview]);

  const tabLabel = (label, n, tone) => (
    <span className="lb-bc-tab-label">
      {label}
      {n > 0 && <span className={`lb-bc-count num${tone ? ` is-${tone}` : ""}`}>{n}</span>}
    </span>
  );

  const tabItems = [
    { key: "1", label: tabLabel(t("bc_tab_pending"), summary?.pending) },
    { key: "0", label: tabLabel(t("sent"), summary?.sent) },
    { key: "2", label: tabLabel(t("bc_tab_failed"), summary?.failed, "red") },
  ].map((item) => ({
    ...item,
    children: item.key === status ? <TabSent status={status} reloadKey={reloadKey} onChanged={refresh} typeLabel={typeLabel} /> : null,
  }));

  const openTab = (key) => {
    setStatus(key);
    navigate(`/login/broadcast/${PATH_OF_TAB[key]}`, { replace: true });
  };

  const nothing = failed && !summary;

  return (
    <div className="lb-bc-page">
      <PageToolbar meter={summary ? { label: "Broadcast", used, limit } : null} hint={t("cmp_q_help")}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          title={nothing ? c("bc_load_note") : undefined}
          disabled={!summary || used >= limit || readOnly()}
          onClick={() => navigate(used >= limit ? "/login/broadcast" : `/login/broadcast/create`)}
        >
          {t("create_broadcast")}
        </Button>
      </PageToolbar>

      {nothing && <LoadFail title={c("bc_load_fail")} note={c("bc_load_note")} onRetry={loadOverview} />}
      {held > 0 && <OverPlanNote>{t("over_note_broadcast", { n: held })}</OverPlanNote>}

      {!nothing && <BroadcastStrip summary={summary} daily={daily} pending={pending} t={t} lang={lang} onShowFailed={() => openTab("2")} />}

      {daily.length > 0 && <DailyPanel rows={daily} typeLabel={typeLabel} onChanged={refresh} />}

      {!nothing && (
        <section className="lb-panel lb-bc-history" aria-labelledby="bc-history-title">
          <div className="lb-panel-head">
            <h2 id="bc-history-title">{t("bc_history_title")}</h2>
          </div>
          <div className="lb-panel-body">
            <Tabs activeKey={status} items={tabItems} onChange={openTab} />
          </div>
        </section>
      )}
    </div>
  );
}
