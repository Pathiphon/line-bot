import React, { useCallback, useEffect, useState } from "react";
import { Button, Checkbox, Drawer, Grid, Input, InputNumber, Popconfirm, Switch } from "antd";
import Table from "../../../ui/SkTable";
import { PlusOutlined } from "@ant-design/icons";
import apiauth from "../../../config/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import RowCards from "../../../ui/RowCards";
import useSave, { saveProblem } from "../../../ui/useSave";
import { fmtBaht } from "../../../ui/format";

const LIMITS = [
  ["limit_promotion", "lim_promotion"],
  ["limit_game_time", "lim_game_time"],
  ["limit_keyword", "lim_keyword"],
  ["limit_broadcast", "lim_broadcast"],
  ["limit_broadcast_daily", "lim_broadcast_daily"],
];
const EMPTY = {
  code: "",
  name: "",
  description: "",
  price: 0,
  duration_days: 30,
  is_trial: false,
  is_active: true,
  sort_order: 0,
  limit_promotion: 0,
  limit_game_time: 0,
  limit_keyword: 0,
  limit_broadcast: 0,
  limit_broadcast_daily: 0,
};

export default function PlansPage() {
  const { c } = useCopy();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [busy, save] = useSave();
  const [failed, setFailed] = useState(false);
  const [switching, setSwitching] = useState(null); // the plan whose "on sale" is being saved
  const phone = Grid.useBreakpoint().md === false;
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await apiauth.get("api/subscription/plans");
      setRows(res.data);
      setFailed(false);
    } catch (e) {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k) => (v) => setEditing((p) => ({ ...p, [k]: v && v.target ? (v.target.type === "checkbox" ? v.target.checked : v.target.value) : v }));

  const submit = () =>
    save(async () => {
      setError("");
      try {
        if (editing.id) await apiauth.put(`api/subscription/plans/${editing.id}`, editing);
        else await apiauth.post("api/subscription/plans", editing);
      } catch (err) {
        setError(err.response?.data?.message || saveProblem(c, err));
        return;
      }
      OpenNotification({ message: c("saved"), type: 1 });
      setEditing(null);
      load();
    });

  const remove = async (row) => {
    try {
      await apiauth.delete(`api/subscription/plans/${row.id}`);
      OpenNotification({ message: c("ad_did_del"), type: 1 });
      load();
    } catch (err) {
      OpenNotification({ message: err.response?.data?.message || c("ad_del_fail"), type: 4 });
    }
  };

  const toggleActive = async (row, on) => {
    setSwitching(row.id);
    try {
      await apiauth.put(`api/subscription/plans/${row.id}`, { is_active: on });
      await load();
    } catch (err) {
      OpenNotification({ message: c("pl_switch_fail"), type: 4 });
    }
    setSwitching(null);
  };

  const limitCell = (v) => (Number(v) > 0 ? <span className="num">{v}</span> : <span className="lb-muted">—</span>);

  const columns = [
    {
      title: c("plan_name"),
      key: "name",
      render: (_, r) => (
        <div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <b>{r.name}</b>
            <span className="lb-tag num">{r.code.toUpperCase()}</span>
            {!!r.is_trial && <span className="lb-tag">{c("trial")}</span>}
          </div>
          {r.description && <div className="lb-muted" style={{ fontSize: 13 }}>{r.description}</div>}
        </div>
      ),
    },
    {
      title: c("plan_price"),
      key: "price",
      align: "right",
      render: (_, r) => (
        <span className="num">
          {r.price > 0 ? fmtBaht(r.price) : c("free")} <span className="lb-muted">{c("per_days", { n: r.duration_days })}</span>
        </span>
      ),
    },
    ...LIMITS.map(([field, label]) => ({ title: c(label), key: field, dataIndex: field, align: "right", render: limitCell })),
    {
      title: c("col_customer"),
      key: "customers",
      dataIndex: "customers",
      align: "right",
      render: (v) => <span className={`num ${v ? "" : "lb-muted"}`}>{v}</span>,
    },
    {
      title: c("plan_active"),
      key: "active",
      align: "center",
      render: (_, r) => <Switch size="small" loading={switching === r.id} checked={!!r.is_active} onChange={(on) => toggleActive(r, on)} aria-label={`${c("plan_active")} ${r.name}`} />,
    },
    {
      title: <span className="lb-visually-hidden">actions</span>,
      key: "actions",
      align: "right",
      render: (_, r) => (
        <div className="lb-row-actions">
          <Button onClick={() => setEditing({ ...r })}>{c("edit")}</Button>
          {r.customers === 0 && (
            <Popconfirm title={c("delete_plan_confirm")} okText={c("delete")} cancelText={c("cancel")} onConfirm={() => remove(r)}>
              <Button danger type="text">
                {c("delete")}
              </Button>
            </Popconfirm>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="lb-stack">
      <section className="lb-panel">
        <div className="lb-panel-body">
          <div className="lb-toolbar">
            <p className="grow lb-muted" style={{ margin: 0 }}>
              {c("plans_sub")}
            </p>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setError(""); setEditing({ ...EMPTY }); }}>
              {c("new_plan")}
            </Button>
          </div>
          {failed ? (
            <LoadFail title={c("pl_load_fail")} note={c("ad_load_note")} onRetry={load} />
          ) : phone ? (
            <RowCards columns={columns} rows={rows} loading={loading} empty={<div className="lb-empty">{c("new_plan")}</div>} />
          ) : (
            <Table rowKey="id" columns={columns} dataSource={rows} loading={loading} pagination={false} scroll={{ x: 960 }} />
          )}
        </div>
      </section>

      <Drawer
        open={!!editing}
        onClose={() => !busy && setEditing(null)}
        width="min(460px, 100vw)"
        title={editing?.id ? `${c("edit")} · ${editing.name}` : c("new_plan")}
        destroyOnClose
        footer={
          <div className="lb-drawer-foot">
            <Button disabled={busy} onClick={() => setEditing(null)}>{c("cancel")}</Button>
            <Button type="primary" onClick={submit} loading={busy}>
              {c("save")}
            </Button>
          </div>
        }
      >
        {editing && (
          <div className="lb-app lb-drawer">
            {error && (
              <div className="lb-auth-error" role="alert">
                {error}
              </div>
            )}
            <label className="lb-field">
              <span>{c("plan_code")}</span>
              <Input value={editing.code} onChange={set("code")} disabled={!!editing.id} maxLength={20} />
              <small className="lb-hint">{c("plan_code_help")}</small>
            </label>
            <label className="lb-field">
              <span>{c("plan_name")}</span>
              <Input value={editing.name} onChange={set("name")} maxLength={60} />
            </label>
            <label className="lb-field">
              <span>{c("plan_desc")}</span>
              <Input value={editing.description || ""} onChange={set("description")} maxLength={160} />
            </label>
            <div className="lb-field-row">
              <label className="lb-field">
                <span>{c("plan_price")}</span>
                <InputNumber min={0} value={editing.price} onChange={set("price")} style={{ width: "100%" }} />
              </label>
              <label className="lb-field">
                <span>{c("plan_duration")}</span>
                <InputNumber min={1} max={3660} value={editing.duration_days} onChange={set("duration_days")} style={{ width: "100%" }} />
              </label>
            </div>
            <fieldset className="lb-fieldset">
              <legend>{c("plan_limits")}</legend>
              <div className="lb-field-row">
                {LIMITS.map(([field, label]) => (
                  <label className="lb-field" key={field}>
                    <span>{c(label)}</span>
                    <InputNumber min={0} max={999} value={editing[field]} onChange={set(field)} style={{ width: "100%" }} />
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="lb-field-row">
              <label className="lb-field">
                <span>{c("plan_order")}</span>
                <InputNumber min={0} value={editing.sort_order} onChange={set("sort_order")} style={{ width: "100%" }} />
              </label>
              <div className="lb-field" style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 22 }}>
                <Checkbox checked={!!editing.is_active} onChange={set("is_active")}>
                  {c("plan_active")}
                </Checkbox>
                <Checkbox checked={!!editing.is_trial} onChange={set("is_trial")}>
                  {c("plan_is_trial")}
                </Checkbox>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
