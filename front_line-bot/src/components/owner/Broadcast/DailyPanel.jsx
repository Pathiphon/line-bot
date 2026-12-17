import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Modal, DatePicker, Tooltip, ConfigProvider, Grid } from "antd";
import { DeleteOutlined, PauseOutlined, CaretRightOutlined, ClockCircleOutlined, EditOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import enUS from "antd/locale/en_US";
import thTH from "antd/locale/th_TH";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import Table from "../../../ui/SkTable";
import { readOnly } from "../../../ui/PageToolbar";
import { useCopy } from "../../../ui/copy";
import { fmtDate, fmtDateTime } from "../../../ui/format";
import TimeField from "../../../ui/TimeField";
import ContentThumb from "./ContentThumb";
import RowCards from "../../../ui/RowCards";
import { BlockedTag, RunErrorShort } from "./RunError";

// Today / tomorrow / yesterday + time, otherwise the full date ("18 ธ.ค. 2026 · 09:00").
export const whenLabel = (t, value, lang = "th") => {
  if (!value) return "—";
  const at = dayjs(value);
  const days = at.startOf("day").diff(dayjs().startOf("day"), "day");
  const time = at.format("HH:mm");
  if (days === 0) return `${t("bc_today")} ${time}`;
  if (days === 1) return `${t("bc_tomorrow")} ${time}`;
  if (days === -1) return `${t("bc_yesterday")} ${time}`;
  return fmtDateTime(at, lang);
};

const stateOf = (row) => (row.status !== 1 ? "ended" : row.paused ? "paused" : "running");

export default function DailyPanel({ rows, typeLabel, onChanged }) {
  const { t, i18n } = useTranslation();
  const { c } = useCopy();
  const lang = i18n.language === "en" ? "en" : "th";
  const phone = Grid.useBreakpoint().md === false;
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);
  const [editing, setEditing] = useState(null); // { row, time, until }
  const [saving, setSaving] = useState(false);

  const togglePause = async (row) => {
    setBusyId(row.id);
    await apiauth
      .put(`api/broadcast/daily/${row.id}/pause`, { paused: !row.paused })
      .then(() => onChanged())
      .catch(() => OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 }));
    setBusyId(null);
  };

  const confirmDelete = (row) => {
    Swal.fire({
      title: `${t("confirm_deletion")}`,
      text: `${row.name || ""} · ${t("bc_delete_daily_text")}`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e5484d",
      cancelButtonColor: "#5b6b81",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      await apiauth
        .delete(`api/broadcast/deleteBroadcast/${row.id}`)
        .then(() => {
          OpenNotification({ message: `${t("deleted_successfully")}`, type: 1 });
          onChanged();
        })
        .catch(() => OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 }));
    });
  };

  const openEdit = (row) =>
    setEditing({ row, time: dayjs(row.scheduled_at), until: row.repeat_until ? dayjs(row.repeat_until) : null });

  const saveEdit = async () => {
    if (!editing?.time) return OpenNotification({ message: `${t("insert_date_time")}`, type: 3 });
    setSaving(true);
    await apiauth
      .put(`api/broadcast/daily/${editing.row.id}`, {
        time: editing.time.format("HH:mm"),
        repeatUntil: editing.until ? editing.until.format("YYYY-MM-DD") : null,
      })
      .then(() => {
        setEditing(null);
        onChanged();
      })
      .catch((err) => {
        const res = err?.response;
        const status = res?.status;
        // Starting an ended one again needs a free slot and a free daily slot.
        if (status === 405 && res.data?.code) {
          const daily = res.data.code === "BROADCAST_DAILY_LIMIT";
          return OpenNotification({ message: `${t(daily ? "cmp_daily_full" : "cmp_limit_full", { used: res.data.used, limit: daily ? res.data.dailyLimit : res.data.limit })}`, type: 3 });
        }
        OpenNotification({ message: `${t(status === 400 ? "bc_end_before_start" : "an_error_occurred")}`, type: status === 400 ? 3 : 4 });
      });
    setSaving(false);
  };

  const columns = [
    {
      title: t("notify_message"),
      key: "name",
      render: (_, row) => (
        <div className="lb-bc-what">
          <ContentThumb items={row.broadcast_items} t={t} />
          <div className="lb-bc-cell">
            <b>{row.name || "—"}</b>
            <small>{typeLabel(row.broadcast_items?.[0]?.type)}</small>
          </div>
        </div>
      ),
    },
    {
      title: t("bc_col_time"),
      key: "time",
      width: 170,
      render: (_, row) => (
        <div className="lb-bc-cell">
          <b className="num">{dayjs(row.scheduled_at).format("HH:mm")}</b>
          <small className="whitespace-nowrap">
            {row.repeat_until
              ? t("bc_until_day", { date: fmtDate(row.repeat_until, lang), interpolation: { escapeValue: false } })
              : t("bc_no_end")}
          </small>
        </div>
      ),
    },
    {
      title: t("bc_col_next"),
      key: "next",
      width: 160,
      render: (_, row) => {
        const state = stateOf(row);
        if (state === "ended") return <span className="lb-muted">—</span>;
        if (row.blocked) return <span className="lb-muted">{t("bc_next_blocked")}</span>;
        if (state === "paused") return <span className="lb-muted">{t("bc_count_paused")}</span>;
        return <span className="num whitespace-nowrap">{whenLabel(t, row.scheduled_at, lang)}</span>;
      },
    },
    {
      title: t("bc_col_last"),
      key: "last",
      render: (_, row) => {
        if (!row.last_run_at) return <span className="lb-muted">{t("bc_never_run")}</span>;
        const failed = row.last_run_status === 2;
        return (
          <div className={`lb-bc-cell${failed ? " is-failed" : ""}`}>
            <span className="num">
              {t(failed ? "bc_last_failed" : "bc_last_sent")} {whenLabel(t, row.last_run_at, lang)}
            </span>
            <small>{failed ? <RunErrorShort t={t} error={row.last_run_error} /> : t("bc_runs_count", { n: row.run_count })}</small>
          </div>
        );
      },
    },
    {
      title: t("bc_col_status"),
      key: "state",
      width: 190,
      render: (_, row) => {
        const state = stateOf(row);
        if (row.blocked) return <BlockedTag t={t} code={row.blocked} />;
        return (
          <span className={`lb-bc-state is-${state}`}>
            <i aria-hidden="true" />
            {t(`bc_state_${state}`)}
          </span>
        );
      },
    },
    {
      title: t("management"),
      key: "actions",
      align: "right",
      width: 250,
      render: (_, row) => {
        const state = stateOf(row);
        return (
          <div className="lb-row-actions">
            {state !== "ended" && (
              <Button
                size="small"
                icon={row.paused ? <CaretRightOutlined /> : <PauseOutlined />}
                loading={busyId === row.id}
                disabled={readOnly()}
                onClick={() => togglePause(row)}
              >
                {t(row.paused ? "bc_resume" : "bc_pause")}
              </Button>
            )}
            {/* Running or paused: edit everything. Ended: only a new time and end, to start it again. */}
            {state !== "ended" ? (
              <Button size="small" icon={<EditOutlined />} disabled={readOnly()} onClick={() => navigate(`/login/broadcast/edit/${row.id}`)}>
                {t("bc_edit")}
              </Button>
            ) : (
              <Button size="small" icon={<ClockCircleOutlined />} disabled={readOnly()} onClick={() => openEdit(row)}>
                {t("bc_restart")}
              </Button>
            )}
            <Tooltip title={t("delete")}>
              <Button
                size="small"
                type="text"
                danger
                icon={<DeleteOutlined />}
                aria-label={t("delete")}
                disabled={readOnly()}
                onClick={() => confirmDelete(row)}
              />
            </Tooltip>
          </div>
        );
      },
    },
  ];

  return (
    <section className="lb-panel lb-bc-daily" aria-labelledby="bc-daily-title">
      <div className="lb-panel-head">
        <h2 id="bc-daily-title">{t("bc_daily_title")}</h2>
        <p>{t("bc_daily_desc")}</p>
      </div>
      <div className="lb-panel-body">
        {phone ? (
          <RowCards columns={columns} rows={rows} rowClassName={(row) => (stateOf(row) === "running" ? "" : "is-dim")} />
        ) : (
          <Table
            rowKey="id"
            dataSource={rows}
            columns={columns}
            pagination={false}
            rowClassName={(row) => (stateOf(row) === "running" ? "" : "is-dim")}
            scroll={{ x: 960 }}
          />
        )}
        <p className="lb-bc-foot">{t("bc_history_hint")}</p>
      </div>

      <ConfigProvider locale={i18n.language === "th" ? thTH : enUS}>
        <Modal
          open={!!editing}
          title={t("bc_edit_schedule")}
          onCancel={() => setEditing(null)}
          onOk={saveEdit}
          okText={t("save")}
          cancelText={t("cancel")}
          confirmLoading={saving}
          destroyOnClose
        >
          {editing && (
            <div className="lb-bc-edit">
              <p className="lb-muted">{editing.row.name}</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bc-edit-time" className="lb-bc-label">
                    {t("bc_daily_time")}
                  </label>
                  <TimeField
                    id="bc-edit-time"
                    label={c("tf_send")}
                    value={editing.time ? editing.time.format("HH:mm") : null}
                    onChange={(v) => setEditing((e) => ({ ...e, time: dayjs(v, "HH:mm") }))}
                  />
                </div>
                <div>
                  <label htmlFor="bc-edit-until" className="lb-bc-label">
                    {t("bc_until")}
                  </label>
                  <DatePicker
                    id="bc-edit-until"
                    className="w-full"
                    allowClear
                    placeholder={t("bc_until_none")}
                    value={editing.until}
                    onChange={(v) => setEditing((e) => ({ ...e, until: v }))}
                    disabledDate={(d) => d.isBefore(dayjs(), "day")}
                  />
                </div>
              </div>
              {editing.row.status !== 1 && <p className="lb-bc-note">{t("bc_ended_note")}</p>}
            </div>
          )}
        </Modal>
      </ConfigProvider>
    </section>
  );
}
