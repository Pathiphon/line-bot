import React, { useCallback, useEffect, useMemo, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { Button, Grid, Input } from "antd";
import { CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import apiauth from "../../../config/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { confirmDelete } from "../../../ui/confirm";
import { useCopy } from "../../../ui/copy";
import copyText from "../../../ui/copyText";
import LoadFail from "../../../ui/LoadFail";
import PageToolbar from "../../../ui/PageToolbar";
import RowCards from "../../../ui/RowCards";
import Table from "../../../ui/SkTable";
import Adduser from "./Adduser";

const SEARCHED = [(r) => r.owner?.name, (r) => r.account_name, (r) => r.webhook_key, (r) => r.channel_access_token, (r) => r.channel_secret];
const small = { fontSize: 13, color: "var(--ink-500)", overflowWrap: "anywhere" };

// /admin/line_token: the LINE channels, each with the webhook address to put into LINE.
export default function Line_Token() {
  const { c } = useCopy();
  const phone = Grid.useBreakpoint().md === false;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // a channel, or {} for a new one

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiauth.get("api/line/AllOwnerLine");
      setRows(data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? rows.filter((r) => SEARCHED.some((get) => String(get(r) || "").toLowerCase().includes(q))) : rows;
  }, [rows, query]);

  const remove = async (row) => {
    const sure = await confirmDelete(c, { title: c("ln_del_t", { name: row.owner?.name || row.account_name }), text: c("ln_del_note") });
    if (!sure) return;
    try {
      await apiauth.delete(`api/line/deleteOwnerLine/${row.id}`);
      OpenNotification({ message: c("ad_did_del"), type: 1 });
      load();
    } catch {
      OpenNotification({ message: c("ad_del_fail"), type: 4 });
    }
  };
  // Shows the address that was copied, so a wrong domain is noticed before it reaches LINE.
  const copyUrl = async (url) => {
    const ok = await copyText(url);
    OpenNotification({
      message: c(ok ? "ln_copied" : "ln_copy_fail"),
      description: <span style={{ overflowWrap: "anywhere", userSelect: "all" }}>{url}</span>,
      type: ok ? 1 : 3,
      duration: ok ? 5 : 15,
    });
  };

  const picture = (path, alt) => <img src={imgUrl(path)} onError={onImgError} alt={alt} loading="lazy" style={{ height: 40, maxWidth: 96, objectFit: "contain", borderRadius: 6 }} />;
  const secret = { title: "Channel secret", key: "secret", dataIndex: "channel_secret", render: (v) => <span style={small}>{v}</span> };
  const token = {
    title: "Channel access token",
    key: "token",
    dataIndex: "channel_access_token",
    render: (v) => (
      <span className="block truncate" style={{ ...small, maxWidth: phone ? "100%" : 144 }} title={v}>
        {v}
      </span>
    ),
  };
  const webhook = {
    title: "Webhook key",
    key: "webhook",
    dataIndex: "webhook_key",
    render: (v, row) => (
      <div className="flex items-center" style={{ gap: 4 }}>
        <span style={small}>{v}</span>
        <Button type="text" size="small" icon={<CopyOutlined />} aria-label={c("ln_copy")} title={c("ln_copy")} onClick={() => copyUrl(row.webhook_url)} />
      </div>
    ),
  };
  const actions = {
    title: c("bt_manage"),
    key: "actions",
    align: "right",
    render: (_, row) => (
      <div className="lb-row-actions">
        <Button size="small" icon={<EditOutlined />} aria-label={c("ad_edit_of", { name: row.owner?.name })} onClick={() => setEditing(row)}>
          {c("edit")}
        </Button>
        <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={c("kw_del", { name: row.owner?.name })} onClick={() => remove(row)} />
      </div>
    ),
  };
  const columns = phone
    ? [
        {
          key: "site",
          render: (_, row) => (
            <div className="flex items-center" style={{ gap: 10, minWidth: 0 }}>
              {picture(row.owner?.img_icon, "")}
              <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                <b>{row.owner?.name}</b>
                <div className="lb-muted" style={{ fontSize: 13 }}>
                  {row.account_name}
                </div>
              </div>
            </div>
          ),
        },
        webhook,
        secret,
        token,
        actions,
      ]
    : [
        { title: c("ln_icon"), key: "icon", render: (_, row) => picture(row.owner?.img_icon, c("ln_icon_of", { name: row.owner?.name })) },
        { title: c("ln_logo"), key: "logo", render: (_, row) => picture(row.owner?.img_logo, c("ln_logo_of", { name: row.owner?.name })) },
        { title: c("ln_site"), key: "site", render: (_, row) => <b>{row.owner?.name}</b> },
        { title: c("ln_account"), key: "account", dataIndex: "account_name" },
        secret,
        token,
        webhook,
        actions,
      ];
  const empty = <div className="lb-empty">{c(rows.length ? "ln_no_match" : "ln_none")}</div>;

  return (
    <div>
      {editing && <Adduser channel={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={load} />}
      <PageToolbar
        hint={
          <>
            {c("ln_all")}{" "}
            <b className="num" style={{ color: "var(--ink-900)" }}>
              {failed || (loading && !rows.length) ? "–" : shown.length}
            </b>
          </>
        }
      >
        <Input type="search" autoComplete="off" prefix={<SearchOutlined aria-hidden="true" />} placeholder={c("ln_search")} aria-label={c("ln_search")} style={{ width: 280, maxWidth: "100%" }} value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>
          {c("ln_add")}
        </Button>
      </PageToolbar>
      {failed ? (
        <LoadFail title={c("ln_load_fail")} note={c("ad_load_note")} onRetry={load} />
      ) : phone ? (
        <RowCards key={query} columns={columns} rows={shown} loading={loading} empty={empty} wide={["webhook", "secret", "token"]} />
      ) : (
        <Table size="middle" scroll={{ x: 800 }} pagination={shown.length > 15 ? { pageSize: 15 } : false} rowKey="id" columns={columns} dataSource={shown} locale={{ emptyText: empty }} loading={loading} />
      )}
    </div>
  );
}
