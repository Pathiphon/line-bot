import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { Button, Grid, Input, Segmented, Select } from "antd";
import Table from "../../../ui/SkTable";
import { Sk } from "../../../ui/Skeleton";
import { ExportOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import apiauth from "../../../config/apiauth";
import configapi from "../../../config/configapi";
import { useCopy } from "../../../ui/copy";
import Scorebug from "../../../ui/Scorebug";
import { fmtDate, fmtNum, limitTone } from "../../../ui/format";
import LoadFail from "../../../ui/LoadFail";
import { Spark } from "../../../ui/TrendChart";
import RenewDrawer from "./RenewDrawer";
import CustomerDrawer, { useOpenPanel } from "./CustomerDrawer";

const SHORT = {
  th: { promotion: "โปร", gameTime: "เวลาเกม", keyword: "คีย์เวิร์ด", broadcast: "Broadcast" },
  en: { promotion: "Promo", gameTime: "Times", keyword: "Keywords", broadcast: "Broadcast" },
};

// The customer form is large and only needed once it is opened.
const Adduser = lazy(() => import("../Home/Adduser"));

const isDisabled = (o) => Number(o.status) !== 0;

export default function Customers() {
  const { c, lang } = useCopy();
  const [rows, setRows] = useState([]);
  const [plans, setPlans] = useState([]);
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [renewing, setRenewing] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const panel = useOpenPanel();
  const screens = Grid.useBreakpoint();
  // Below 1200px the table would scroll its actions out of view; rows stack instead.
  const compact = screens.xl === false;
  const phone = screens.md === false;

  const load = useCallback(async () => {
    try {
      const [cust, pl, all] = await Promise.all([
        apiauth.get("api/subscription/customers"),
        apiauth.get("api/subscription/plans"),
        apiauth.get("api/owner/allOwnerAdmin"),
      ]);
      setRows(cust.data);
      setPlans(pl.data);
      setOwners(all.data);
      setFailed(false);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // After a renewal or an edit the open detail follows the fresh row.
  useEffect(() => {
    setViewing((v) => (v ? rows.find((r) => r.id === v.id) || null : v));
  }, [rows]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      expiring: rows.filter((r) => !r.expired && r.days_left <= 7 && !isDisabled(r)).length,
      expired: rows.filter((r) => r.expired && !isDisabled(r)).length,
      disabled: rows.filter(isDisabled).length,
    }),
    [rows]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => {
        if (filter === "expiring") return !r.expired && r.days_left <= 7 && !isDisabled(r);
        if (filter === "expired") return r.expired && !isDisabled(r);
        if (filter === "disabled") return isDisabled(r);
        return true;
      })
      .filter((r) => !q || `${r.name} ${r.username}`.toLowerCase().includes(q))
      .sort((a, b) => dayjsValue(a.expires_at) - dayjsValue(b.expires_at));
  }, [rows, query, filter]);

  const openEditor = (id) => {
    setEditId(id);
    setEditorOpen(true);
  };
  const toggleEditor = () => {
    setEditorOpen((v) => !v);
    setEditId(null);
  };

  const columns = [
    {
      title: c("col_customer"),
      key: "customer",
      render: (_, r) => (
        <div className="lb-cell-customer">
          <div className="lb-avatar" aria-hidden="true">
            {r.img_icon ? <img src={`${configapi.API_SERVER}${r.img_icon}`} alt="" loading="lazy" /> : (r.name || "?").slice(0, 1)}
          </div>
          <div style={{ minWidth: 0 }}>
            <button type="button" className="lb-cust-link" onClick={() => setViewing(r)}>
              {r.name}
            </button>
            <small>
              {r.username}
              {" · "}
              <span className={r.line_channels ? "" : "lb-muted"}>LINE {r.line_channels}</span>
              {isDisabled(r) && (
                <>
                  {" · "}
                  <span className="lb-tag lb-tag--red">{c("disabled")}</span>
                </>
              )}
            </small>
          </div>
        </div>
      ),
    },
    {
      title: c("col_status"),
      key: "status",
      render: (_, r) => {
        const on = (r.usage || []).filter((u) => u.limit > 0);
        return (
          <div className="lb-cust-status">
            <Scorebug
              size="row"
              planCode={r.plan_code}
              planName={r.plan_name}
              daysLeft={r.days_left}
              expired={r.expired}
              note={fmtDate(r.expires_at, lang)}
            />
            {on.length ? (
              <div className="lb-cust-lims" aria-label={c("col_usage")}>
                {on.map((u) => (
                  <span key={u.key} className={`tone-${limitTone(u.used, u.limit)}`}>
                    {SHORT[lang][u.key]} <b>{u.used}/{u.limit}</b>
                  </span>
                ))}
              </div>
            ) : (
              <div className="lb-cust-lims lb-muted">{c("usage_none")}</div>
            )}
          </div>
        );
      },
    },
    {
      title: c("col_replies"),
      key: "replies",
      width: 140,
      render: (_, r) => {
        const total = (r.activity || []).reduce((a, b) => a + b, 0);
        return (
          <div className="lb-cust-replies" title={c("col_replies_hint")}>
            <span className={`num ${total ? "" : "lb-muted"}`}>{fmtNum(total)}</span>
            {total > 0 && <Spark values={r.activity} />}
          </div>
        );
      },
    },
    {
      title: <span className="lb-visually-hidden">{c("col_actions") || "actions"}</span>,
      key: "actions",
      align: "right",
      width: 290,
      render: (_, r) => (
        <div className="lb-row-actions">
          <Button type="primary" onClick={() => setRenewing(r)}>
            {c("renew")}
          </Button>
          <Button
            icon={<ExportOutlined />}
            disabled={isDisabled(r)}
            loading={panel.busyId === r.id}
            onClick={() => panel.open(r)}
            title={isDisabled(r) ? c("actas_disabled") : c("actas_hint")}
          >
            {c("actas_short")}
          </Button>
          <Button onClick={() => openEditor(r.id)}>{c("edit")}</Button>
        </div>
      ),
    },
  ];

  // Narrow screens get one stacked column so the renew action never scrolls out of reach.
  const compactColumns = [
    {
      title: c("col_customer"),
      key: "stack",
      render: (_, r) => (
        <div className="lb-stack-cell">
          {columns[0].render(_, r)}
          {columns[1].render(_, r)}
          <div className="lb-cust-replies-row">
            <span className="lb-muted">{c("col_replies")}</span>
            {columns[2].render(_, r)}
          </div>
          {columns[3].render(_, r)}
        </div>
      ),
    },
  ];

  // First load: no zeros that read as "no customers"; the strip and filter counts wait for data.
  const pending = loading && rows.length === 0;
  const n = (v) => (pending || failed ? "" : v);
  const stat = (v) => (failed ? "–" : pending ? <Sk w={48} h={30} style={{ margin: "6px 0 2px" }} /> : v);

  const filters = [
    { value: "all", label: `${c("filter_all")} ${n(counts.all)}` },
    { value: "expiring", label: `${c("filter_expiring")} ${n(counts.expiring)}` },
    { value: "expired", label: `${c("filter_expired")} ${n(counts.expired)}` },
    { value: "disabled", label: `${c("filter_disabled")} ${n(counts.disabled)}` },
  ];

  return (
    <div className="lb-stack">
      <div className="lb-strip">
        <div>
          <div className="lb-strip-label">{c("stat_customers")}</div>
          <div className="lb-strip-value num">{stat(counts.all)}</div>
        </div>
        <div>
          <div className="lb-strip-label">{c("stat_expiring")}</div>
          <div className={`lb-strip-value num ${counts.expiring && !failed ? "tone-amber" : ""}`}>{stat(counts.expiring)}</div>
        </div>
        <div>
          <div className="lb-strip-label">{c("stat_expired")}</div>
          <div className={`lb-strip-value num ${counts.expired && !failed ? "tone-red" : ""}`}>{stat(counts.expired)}</div>
        </div>
        <div>
          <div className="lb-strip-label">{c("filter_disabled")}</div>
          <div className="lb-strip-value num">{stat(counts.disabled)}</div>
        </div>
      </div>

      <section className="lb-panel">
        <div className="lb-panel-body">
          <div className="lb-toolbar">
            <Input
              className="grow"
              allowClear
              type="search"
              autoComplete="off"
              prefix={<SearchOutlined aria-hidden="true" />}
              placeholder={c("search_customers")}
              aria-label={c("search_customers")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {phone ? (
              <Select options={filters} value={filter} onChange={setFilter} aria-label={c("filter_label")} style={{ flex: "1 1 140px" }} />
            ) : (
              <Segmented options={filters} value={filter} onChange={setFilter} />
            )}
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor(null)}>
              {c("add_customer")}
            </Button>
          </div>
          {panel.errorId && !viewing && (
            <div className="lb-auth-error" role="alert">
              {panel.errorText}
            </div>
          )}
          {failed ? (
            <LoadFail title={c("cu_load_fail")} note={c("ad_load_note")} onRetry={load} />
          ) : (
            <Table
              rowKey="id"
              columns={compact ? compactColumns : columns}
              showHeader={!compact}
              dataSource={shown}
              loading={loading}
              pagination={shown.length > 20 ? { pageSize: 20, showSizeChanger: false } : false}
              scroll={compact ? undefined : { x: 960 }}
              locale={{ emptyText: <div className="lb-empty">{rows.length ? c("no_match") : c("no_customers")}</div> }}
            />
          )}
        </div>
      </section>

      <CustomerDrawer
        open={!!viewing}
        customer={viewing}
        panel={panel}
        onClose={() => setViewing(null)}
        onRenew={(r) => setRenewing(r)}
        onEdit={(id) => openEditor(id)}
      />

      <RenewDrawer
        open={!!renewing}
        customer={renewing}
        plans={plans}
        onClose={() => setRenewing(null)}
        onSaved={() => {
          setRenewing(null);
          load();
        }}
      />

      {editorOpen && (
        <Suspense fallback={null}>
          <Adduser isModalUser={editorOpen} showModalUser={toggleEditor} getId={editId} get_Alluser={load} allUser={owners} />
        </Suspense>
      )}
    </div>
  );
}

function dayjsValue(d) {
  const t = d ? new Date(d).getTime() : 0;
  return Number.isNaN(t) ? 0 : t;
}
