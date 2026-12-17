import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Grid, Input, Segmented } from "antd";
import Table from "../../../ui/SkTable";
import { SearchOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import apiauth from "../../../config/apiauth";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import RowCards from "../../../ui/RowCards";
import { fmtBaht, fmtDate, fmtDateTime } from "../../../ui/format";
import { describeHistory } from "../../../ui/history";

const TYPE_TONE = { renew: "live", change_plan: "amber", adjust: "", create: "", legacy: "" };

export default function HistoryPage() {
  const { c, lang } = useCopy();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30");
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState(false);
  const phone = Grid.useBreakpoint().md === false;
  const latest = useRef(0); // only the last range asked for may fill the table

  const load = useCallback(async () => {
    const turn = ++latest.current;
    setLoading(true);
    const from = range === "all" ? undefined : dayjs().subtract(Number(range), "day").format("YYYY-MM-DD");
    try {
      const { data } = await apiauth.get("api/subscription/history", { params: { from, limit: 1000 } });
      if (turn !== latest.current) return;
      setRows(data);
      setFailed(false);
    } catch {
      if (turn !== latest.current) return;
      setFailed(true);
    }
    setLoading(false);
  }, [range]);
  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => `${r.owner?.name || ""} ${r.note || ""}`.toLowerCase().includes(q)) : rows;
  }, [rows, query]);
  const meta = useMemo(() => describeHistory(rows), [rows]);
  const total = shown.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const columns = [
    { title: c("col_when"), key: "when", dataIndex: "createdAt", render: (v) => <span className="num">{fmtDateTime(v, lang)}</span>, width: 170 },
    { title: c("col_customer"), key: "owner", render: (_, r) => <b>{r.owner?.name || `#${r.ownerId}`}</b> },
    {
      title: c("col_type"),
      key: "type",
      render: (_, r) => {
        const v = meta.get(r.id)?.type || "legacy";
        return <span className={`lb-tag ${TYPE_TONE[v] ? `lb-tag--${TYPE_TONE[v]}` : ""}`}>{c(`type_${v}`)}</span>;
      },
    },
    { title: c("col_plan"), key: "plan", dataIndex: "plan_code", render: (v) => <span className="num">{v ? String(v).toUpperCase() : "—"}</span> },
    {
      title: c("col_days"),
      key: "days",
      align: "right",
      render: (_, r) => {
        const d = meta.get(r.id)?.days || 0;
        return <span className="num">{d > 0 ? `+${d}` : "—"}</span>;
      },
    },
    { title: c("col_amount"), key: "amount", dataIndex: "amount", align: "right", render: (v) => <span className="num">{v ? fmtBaht(v) : "—"}</span> },
    {
      title: c("col_period"),
      key: "period",
      render: (_, r) => (
        <span className="num lb-muted">
          {fmtDate(r.previous_expires_at, lang)} → <b style={{ color: "var(--ink-900)" }}>{fmtDate(r.new_expires_at, lang)}</b>
        </span>
      ),
    },
    { title: c("col_note"), key: "note", dataIndex: "note", render: (v) => <span className="lb-muted">{v || (phone ? "—" : "")}</span> },
  ];
  // On a phone each row is a card: whose it is on top, then when, what and how much.
  const [when, owner, ...others] = columns;
  const empty = <div className="lb-empty">{c("no_history")}</div>;

  return (
    <section className="lb-panel">
      <div className="lb-panel-body">
        <div className="lb-toolbar">
          <Input
            className="grow"
            allowClear
            prefix={<SearchOutlined aria-hidden="true" />}
            placeholder={c("search_customers")}
            aria-label={c("search_customers")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Segmented
            value={range}
            onChange={setRange}
            options={[
              { value: "30", label: `30 ${c("days")}` },
              { value: "90", label: `90 ${c("days")}` },
              { value: "365", label: `365 ${c("days")}` },
              { value: "all", label: c("filter_all") },
            ]}
          />
          <div className="lb-total">
            <span className="lb-muted">{c("total_received")}</span> <b className="num">{failed || (loading && !rows.length) ? "–" : fmtBaht(total)}</b>
          </div>
        </div>
        {failed ? (
          <LoadFail title={c("hs_load_fail")} note={c("ad_load_note")} onRetry={load} />
        ) : phone ? (
          <RowCards key={`${range} ${query}`} columns={[owner, when, ...others]} rows={shown} loading={loading} empty={empty} wide={["period", "note"]} />
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={shown}
            loading={loading}
            scroll={{ x: 1000 }}
            pagination={shown.length > 30 ? { pageSize: 30, showSizeChanger: false } : false}
            locale={{ emptyText: empty }}
          />
        )}
      </div>
    </section>
  );
}
