import React, { useState, useEffect } from "react";
import apiauth from "../../../config/owner/apiauth";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";
import config from "../../../config/configapi";
import { Button, Tooltip, Grid } from "antd";
import { Sk } from "../../../ui/Skeleton";
import { useCopy } from "../../../ui/copy";
import { confirmDelete } from "../../../ui/confirm";
import LoadFail from "../../../ui/LoadFail";
import Table from "../../../ui/SkTable";
import { CopyOutlined, DeleteOutlined, EditOutlined, GiftOutlined, SyncOutlined } from "@ant-design/icons";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { useNavigate } from "react-router-dom";
import { AnswerThumb } from "../Keyword/Answer";
import { readOnly } from "../../../ui/PageToolbar";
import { fmtDateTime } from "../../../ui/format";
import RunError, { BlockedTag } from "./RunError";
import RowCards from "../../../ui/RowCards";

const CREATE_BROADCAST_PATH = "/login/broadcast/create";

// One tab of the Broadcast list. status 1 = waiting, 0 = sent, 2 = failed.
// Sent and failed also list every run of the daily broadcasts (row.daily), newest first.
export default function TabSent({ status, reloadKey, onChanged, typeLabel }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "th";
  const phone = Grid.useBreakpoint().md === false;
  const navigate = useNavigate();
  const { c } = useCopy();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [dataSource, setDataSource] = useState([]);
  const URL_HOST = `${config.API_SERVER}`;

  useEffect(() => {
    get_BroadcastStatus_Sent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, reloadKey]);

  const get_BroadcastStatus_Sent = async () => {
    setLoading(true);
    await apiauth
      .get(`api/broadcast/history/${status}`)
      .then((res) => {
        setDataSource(res.data || []);
        setFailed(false);
      })
      .catch(() => setFailed(true));
    setLoading(false);
  };

  // ── Copy -> prefill Create_Broadcast ───────────────────────────────────────
  // ส่ง record ทั้งก้อนไปทาง navigation state ให้ Create_Broadcast hydrate เป็น blocks
  const handleCopy = (record) => {
    navigate(CREATE_BROADCAST_PATH, { state: { cloneData: record } });
  };

  const renderTypeTag = (type) => (
    <span className="lb-tag" style={{ alignSelf: "flex-start" }}>
      {typeLabel(type)}
    </span>
  );

  // ── Message content renderer ──────────────────────────────────────────────
  const renderMessageContent = (items = [], name) => {
    if (!items || items.length === 0)
      return <span className="lb-muted">—</span>;

    return (
      <div className="flex flex-row gap-3 max-h-[150px] overflow-hidden">
        {items.map((item, idx) => {
          const { type } = item;

          return (
            <div key={idx} className="flex flex-col gap-2">
              {renderTypeTag(type)}

              {type === "text" && (
                <p
                  className="text-sm leading-relaxed whitespace-pre-wrap break-words max-w-xs m-0"
                  style={{ color: "var(--ink-500)" }}
                >
                  {item.text_message || "—"}
                </p>
              )}

              {type === "image" && (
                <div
                  className="w-24 h-24 overflow-hidden"
                  style={{ borderRadius: 8, border: "1px solid var(--line)" }}
                >
                  <LazyLoadImage
                    src={item.img_message ? `${URL_HOST}${item.img_message}` : undefined}
                    alt={c("bc_picture_of", { name: name || "—" })}
                    className="object-cover w-full h-full"
                    placeholder={
                      <div
                        className="flex items-center justify-center w-full h-full"
                        style={{ background: "var(--surface-sunk)" }}
                      >
                        <Sk w="100%" h="100%" r={0} />
                      </div>
                    }
                  />
                </div>
              )}

              {type === "gameTime" &&
                (() => {
                  const schedules = item.owner_game_time?.owner_game_schedules || [];
                  const visible = schedules.slice(0, 4);
                  const overflow = schedules.length - 4;

                  return (
                    <div className="flex items-center gap-2 flex-wrap">
                      {visible.map((schedule, gIdx) => {
                        const imgPath = schedule.game?.img_game;
                        const imgSrc = imgPath ? `${URL_HOST}${imgPath.replace(/\\/g, "/")}` : undefined;

                        return (
                          <LazyLoadImage
                            key={gIdx}
                            className="h-8 lg:h-16  object-cover m-0 rounded-md"
                            alt={schedule.game?.game_name || `game-${gIdx}`}
                            src={imgSrc}
                          />
                        );
                      })}

                      {overflow > 0 && <span className="lb-kbd num">+{overflow}</span>}

                      {schedules.length === 0 && <span className="lb-muted text-sm">—</span>}
                    </div>
                  );
                })()}

              {type === "gameSet" &&
                (() => {
                  const set = item.owner_game_set;
                  if (!set) return <span className="lb-muted text-sm">{t("gs_set_missing")}</span>;
                  const games = [...(set.items || [])].sort((x, y) => x.order - y.order).filter((it) => it.game);
                  const overflow = games.length - 3;
                  return (
                    <div className="flex flex-col gap-1">
                      <span className="text-sm" style={{ color: "var(--ink-700)" }}>{set.name}</span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {games.slice(0, 3).map((it) => (
                          <LazyLoadImage
                            key={it.id}
                            className="h-8 lg:h-16 object-cover m-0 rounded-md"
                            alt={it.game.game_name}
                            src={`${URL_HOST}${it.game.img_game.replace(/\\/g, "/")}`}
                          />
                        ))}
                        {overflow > 0 && <span className="lb-kbd num">+{overflow}</span>}
                      </div>
                    </div>
                  );
                })()}

              {type === "keyword" &&
                (item.keyword ? (
                  <div className="lb-bc-kw">
                    <AnswerThumb k={item.keyword} />
                    <span>{item.keyword.keyword}</span>
                  </div>
                ) : (
                  <span className="lb-muted text-sm">{t("bc_keyword_missing")}</span>
                ))}

              {type === "promotion" && (
                <div
                  className="h-16 w-28 flex flex-col items-center justify-center gap-1 text-center"
                  style={{
                    background: "var(--surface-sunk)",
                    border: "1px solid var(--line)",
                    borderRadius: 8,
                    color: "var(--ink-400)",
                  }}
                >
                  <GiftOutlined style={{ fontSize: 18 }} />
                  <span className="text-xs font-medium">{t("promotion")}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const dateCell = (val) =>
    val ? (
      <span className="num text-sm whitespace-nowrap">{fmtDateTime(val, lang)}</span>
    ) : (
      <span className="lb-muted text-sm">—</span>
    );

  // ── Columns ───────────────────────────────────────────────────────────────
  const columns = [
    {
      title: t("notify_message"),
      key: "name",
      width: 220,
      render: (_, row) => (
        <div className="lb-bc-name">
          <span className="text-sm font-medium">{row.name || "—"}</span>
          {row.daily && (
            <span className="lb-tag lb-bc-daily-tag">
              <SyncOutlined aria-hidden="true" />
              {t("bc_daily_tag")}
            </span>
          )}
          {row.blocked && <BlockedTag t={t} code={row.blocked} />}
          {row.editedSince && <span className="lb-bc-edited">{t("bc_edited_since")}</span>}
        </div>
      ),
    },
    {
      title: t("type"),
      key: "broadcast_items",
      render: (_, record) => renderMessageContent(record.broadcast_items, record.name),
    },
    {
      title: t("schedul"),
      dataIndex: "at",
      key: "at",
      width: 170,
      align: "center",
      render: dateCell,
    },
    status === "2"
      ? {
          title: t("bc_reason"),
          dataIndex: "error",
          key: "error",
          width: 260,
          render: (error) => <RunError t={t} error={error} />,
        }
      : {
          title: t("created_on"),
          dataIndex: "createdAt",
          key: "createdAt",
          width: 170,
          align: "center",
          render: dateCell,
        },
    {
      title: `${t("management")}`,
      align: "center",
      key: "actions",
      width: 170,
      render: (_, row) => (
        <div className="lb-row-actions">
          {/* Waiting ones can still change; the server refuses in the last 2 minutes before the send. */}
          {status === "1" && (
            <Button size="small" icon={<EditOutlined />} disabled={readOnly()} onClick={() => navigate(`/login/broadcast/edit/${row.id}`)}>
              {t("bc_edit")}
            </Button>
          )}
          <Button size="small" icon={<CopyOutlined />} disabled={readOnly()} onClick={() => handleCopy(row)}>
            {t("copy")}
          </Button>
          {/* A daily run is removed together with its daily broadcast, in the section above. */}
          {!row.daily && (
            <Tooltip title={t("delete")}>
              <Button
                size="small"
                type="text"
                danger
                icon={<DeleteOutlined />}
                aria-label={t("delete")}
                disabled={readOnly()}
                onClick={() => showDeleteConfirm(row)}
              />
            </Tooltip>
          )}
        </div>
      ),
    },
  ];

  const showDeleteConfirm = (row) => {
    confirmDelete(c, { title: t("confirm_deletion"), text: row.name || "" }).then(async (sure) => {
      if (sure) {
        await apiauth
          .delete(`api/broadcast/deleteBroadcast/${row.id}`)
          .then(() => {
            onChanged();
            OpenNotification({ message: `${t("deleted_successfully")}`, type: 1 });
          })
          .catch(() => {
            OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
          });
      }
    });
  };

  const empty = <div className="lb-empty">{t("no_data")}</div>;

  if (failed) return <LoadFail title={c("bc_tab_fail")} note={c("ad_load_note")} onRetry={get_BroadcastStatus_Sent} />;
  if (phone) {
    return <RowCards columns={columns} rows={dataSource} rowKey="key" loading={loading} empty={empty} moreLabel={t("bc_show_more")} wide={["broadcast_items", "error"]} />;
  }

  return (
    <Table
      rowKey="key"
      dataSource={dataSource}
      columns={columns}
      loading={loading}
      pagination={dataSource.length > 20 ? { pageSize: 20, showSizeChanger: false } : false}
      locale={{ emptyText: empty }}
      scroll={{ x: 900 }}
    />
  );
}
