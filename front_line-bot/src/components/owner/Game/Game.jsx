import React, { useContext, useMemo, useState, useEffect } from "react";
import {
  HolderOutlined,
  ArrowRightOutlined,
  RightOutlined,
  EditOutlined,
  UpOutlined,
  DownOutlined,
} from "@ant-design/icons";
import { DndContext } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";

import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button, Switch, Input } from "antd";
import Table from "../../../ui/SkTable";
import API_URL from "../../../config/api";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import OpenNotification from "../../../Toast/OpenNotification";
import config from "../../../config/configapi";
import imageEmpty from "../../../image/emptyimg.png";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { useTranslation } from "react-i18next";
import apiauth from "../../../config/owner/apiauth";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import PageToolbar, { readOnly } from "../../../ui/PageToolbar";

const RowContext = React.createContext({});

const ProviderImage = React.memo(({ src, fallback, alt }) => {
  return (
    <LazyLoadImage
      className="h-20 md:h-28 lg:h-16 object-contain m-0 rounded-md"
      alt={alt || ""}
      src={src || fallback}
      onError={({ currentTarget }) => {
        currentTarget.onerror = null; // ป้องกัน loop
        currentTarget.src = fallback;
      }}
    />
  );
});

const Row = (props) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: props["data-row-key"],
  });
  const style = {
    ...props.style,
    transform: CSS.Translate.toString(transform),
    transition,
    ...(isDragging
      ? {
          position: "relative",
          // zIndex: 9999,
        }
      : {}),
  };
  const contextValue = useMemo(
    () => ({
      setActivatorNodeRef,
      listeners,
    }),
    [setActivatorNodeRef, listeners],
  );
  return (
    <RowContext.Provider value={contextValue}>
      <tr {...props} ref={setNodeRef} style={style} {...attributes} />
    </RowContext.Provider>
  );
};

const DragHandle = () => {
  const { setActivatorNodeRef, listeners } = useContext(RowContext);
  return (
    <Button
      type="text"
      size="small"
      icon={<HolderOutlined />}
      style={{
        cursor: "move",
      }}
      ref={setActivatorNodeRef}
      {...listeners}
    />
  );
};

// min → max in neutral ink with a muted arrow (Kanit tabular numerals).
function RangeCell({ from, to }) {
  return (
    <span
      className="num"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        whiteSpace: "nowrap",
        fontWeight: 500,
        color: "var(--ink-900)",
      }}
    >
      <span>{from}</span>
      <ArrowRightOutlined
        aria-hidden="true"
        style={{ fontSize: 11, color: "var(--ink-400)" }}
      />
      <span>{to}</span>
    </span>
  );
}

// A translated hint whose quoted LINE keyword ('BONUSTIME') is shown as a key chip.
function KeywordHint({ text, keyword }) {
  const parts = String(text).split(`'${keyword}'`);
  if (parts.length < 2) return text;
  return (
    <>
      {parts[0]}
      <span className="lb-kbd">{keyword}</span>
      {parts.slice(1).join(`'${keyword}'`)}
    </>
  );
}

const groupBox = {
  background: "var(--surface-sunk)",
  border: "1px solid var(--line-soft)",
  borderRadius: 8,
  padding: 12,
};
const groupLabel = {
  fontSize: 13,
  fontWeight: 500,
  color: "var(--ink-500)",
  margin: "0 0 8px",
};
// muted arrow between the min and max inputs
const groupArrow = <ArrowRightOutlined
  aria-hidden="true"
  style={{ fontSize: 12, color: "var(--ink-400)", flex: "none" }}
/>;

const Game = () => {
  const { t } = useTranslation();
  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));
  const URL_HOST = `${config.API_SERVER}`;
  const [allProvider, setAllProvider] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState(allProvider);
  const [start_winrate, setStart_winrate] = useState("");
  const [end_winrate, setEnd_winrate] = useState("");
  const [start_spin, setStart_spin] = useState("");
  const [end_spin, setEnd_spin] = useState("");
  const [start_multiply, setStart_multiply] = useState("");
  const [end_multiply, setEnd_multiply] = useState("");

  const [selectedProviderIds, setSelectedProviderIds] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [editingOrderValue, setEditingOrderValue] = useState("");
  const [showInputs, setShowInputs] = useState(false);

  useEffect(() => {
    get_allProvider();
  }, []);

  const clearForm = () => {
    setAllProvider([]);
    setDataSource([]);
    setSelectedProviderIds([]);
    setSelectedRowKeys([]);
    setStart_winrate("");
    setEnd_winrate("");
    setStart_spin("");
    setEnd_spin("");
    setStart_multiply("");
    setEnd_multiply("");
  };

  const get_allProvider = async () => {
    setLoading(true);
    setAllProvider([]);
    setDataSource([]);
    await apiauth
      .get(`api/game_provider/allProviderOnOwner/${ownerId}`)
      .then((res) => {
        const getallProvider = res.data;
        if (getallProvider.length !== 0) {
          setAllProvider(getallProvider);
          setDataSource(getallProvider);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoading(false);
  };

  const handleOrderCommit = (record, newOrderStr) => {
    const newOrder = parseInt(newOrderStr, 10);
    const total = dataSource.length;
    if (!newOrderStr || isNaN(newOrder) || newOrder < 1 || newOrder > total) {
      setEditingOrderId(null);
      setEditingOrderValue("");
      return;
    }

    const currentIndex = dataSource.findIndex((r) => r.order === record.order);
    const targetIndex = newOrder - 1;

    if (currentIndex === targetIndex) {
      setEditingOrderId(null);
      setEditingOrderValue("");
      return;
    }

    const reordered = arrayMove(dataSource, currentIndex, targetIndex);
    setDataSource(reordered);
    setAllProvider(reordered);
    setEditingOrderId(null);
    setEditingOrderValue("");

    const data_neworder = reordered.map((item, index) => ({
      id: item.id,
      order: index + 1,
    }));

    apiauth
      .put(`api/game_provider/updateOrderOwnerProvider`, data_neworder)
      .catch(() => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  const columns = useMemo(
    () => [
      {
        key: "sort",
        align: "center",
        width: 80,       
        render: () => <DragHandle />,
        responsive: ['md'],
      },
      {
        title: `${t("no_number")}`,
        width: "5%",
        render: (_, record, index) => {
          const isEditing = editingOrderId === record.order;
          return isEditing ? (
            <input
              autoFocus
              type="number"
              min={1}
              max={dataSource.length}
              value={editingOrderValue}
              onChange={(e) => setEditingOrderValue(e.target.value)}
              onBlur={() => handleOrderCommit(record, editingOrderValue)}
              onKeyDown={(e) => {
                if (e.key === "Enter")
                  handleOrderCommit(record, editingOrderValue);
                if (e.key === "Escape") {
                  setEditingOrderId(null);
                  setEditingOrderValue("");
                }
              }}
              className="num"
              aria-label={t("click_change_order")}
              style={{
                width: 56,
                height: 28,
                padding: "0 6px",
                border: "1px solid var(--ink-900)",
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 600,
                textAlign: "center",
                color: "var(--ink-900)",
                background: "var(--surface)",
              }}
            />
          ) : (
            <div
              className="flex items-center justify-center cursor-pointer group"
              title={t("click_change_order")}
              onClick={() => {
                setEditingOrderId(record.order);
                setEditingOrderValue(String(index + 1));
              }}
              style={{ gap: 4 }}
            >
              <span
                className="lb-kbd num"
                style={{
                  minWidth: 28,
                  display: "inline-block",
                  textAlign: "center",
                }}
              >
                {index + 1}
              </span>
              <EditOutlined
                aria-hidden="true"
                style={{ fontSize: 11, color: "var(--ink-400)" }}
                className="opacity-0 group-hover:opacity-100 select-none"
              />
            </div>
          );
        },
      },
      {
        title: `${t("img_icon")}`,
        render: (_, record) => (
          <ProviderImage
            src={`${URL_HOST}${record.game_provider.img_provider}`}
            fallback={imageEmpty}
            alt={record?.game_provider?.provider_name}
          />
        ),
      },
      {
        title: `${t("camp_name")}`,
        // dataIndex: "provider_name",
        render: (_, allProvider) => (
          <p
            className="my-auto truncate"
            style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)" }}
          >
            {" "}
            {(allProvider?.game_provider.provider_name).toUpperCase()}
          </p>
        ),
      },
      {
        title: `${t("winrate_txt")}`,
        // dataIndex: "provider_name",
        render: (_, allProvider) => (
          <RangeCell
            from={`${allProvider.start_winrate} %`}
            to={`${allProvider.end_winrate} %`}
          />
        ),
      },
      {
        title: `${t("spin_txt")}`,
        // dataIndex: "provider_name",
        render: (_, allProvider) => (
          <RangeCell
            from={`${allProvider.start_spin} %`}
            to={`${allProvider.end_spin} %`}
          />
        ),
      },
      {
        title: `${t("multiply_txt")}`,
        // dataIndex: "provider_name",
        render: (_, allProvider) => (
          <RangeCell
            from={`x ${allProvider.start_multiply}`}
            to={`x ${allProvider.end_multiply}`}
          />
        ),
      },
      {
        title: `${t("status")}`,
        dataIndex: "status",
        render: (status, allProvider) => (
          <div>
            {/* {status === 0 ? (
              <CheckCircleIcon className="text-green-600 ml-0.5 scale-75" />
            ) : (
              <CancelIcon className="text-red-600 ml-0.5 scale-75" />
            )}

            <Switch
              name="status"
              color={status === 0 ? "success" : "error"}
              checked={status === 0 ? true : false}
              onChange={() => ChangeStatus(status, allProvider.id)}
            /> */}
            <Switch
              checkedChildren={t("enable")}
              unCheckedChildren={t("disable")}
              checked={status === 0 ? true : false}
              onChange={() => ChangeStatus(status, allProvider.id)}
            />
          </div>
        ),
      },
      {
        title: `${t("management")}`,
        dataIndex: "id",
        align: "right",
        width: "15%",
        render: (id, allProvider) => (
          <div className="flex justify-end gap-3">
            <p className="text-xs  my-auto truncate ">{allProvider.length}</p>
            <Link
              className="my-auto"
              to={`/login/game_setting/${id}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 32,
                padding: "0 12px",
                borderRadius: 8,
                border: "1px solid var(--line)",
                background: "var(--surface)",
                color: "var(--ink-900)",
                fontWeight: 500,
                whiteSpace: "nowrap",
                textDecoration: "none",
              }}
            >
              {t("detail")}
              <RightOutlined
                aria-hidden="true"
                style={{ fontSize: 11, color: "var(--ink-400)" }}
              />
            </Link>
          </div>
        ),
      },
    ],
    [t, URL_HOST, editingOrderId, editingOrderValue, dataSource],
  );

  // const rowSelection = {
  //   selectedRowKeys: selectedProviderIds,
  //   onChange: (selectedRowKeys, selectedRows) => {
  //     // เก็บเฉพาะ providerId (id ของ record)
  //     const ids = selectedRows.map((row) => row.id);
  //     setSelectedProviderIds(ids);
  //   },
  //   getCheckboxProps: (record) => ({
  //     name: record.id,
  //   }),
  // };

  const rowSelection = {
    selectedRowKeys: selectedRowKeys,
    onChange: (keys, selectedRows) => {
      setSelectedRowKeys(keys); // keys คือ order[]
      const ids = selectedRows.map((row) => row.id);
      setSelectedProviderIds(ids); // เก็บ id ไว้ใช้ส่ง API แยกต่างหาก
    },
    getCheckboxProps: (record) => ({
      name: record.id,
    }),
  };

  const ChangeStatus = async (status, id) => {
    const newStatus = status === 0 ? 1 : 0; // toggle 0↔1

    // 1. อัปเดต UI ทันที ไม่ต้องรอ API
    setDataSource((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: newStatus } : item,
      ),
    );

    try {
      // 2. ส่งไป API เฉพาะ id นั้น
      await apiauth
        .put(`api/game_provider/updateStatusOwnerProvider/${id}`, {
          status: newStatus,
        })
        .then(() => {
          get_allProvider();
        });
    } catch (err) {
      // 3. ถ้า API fail → rollback กลับค่าเดิม
      setDataSource((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: status } : item,
        ),
      );
      OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
    }
  };

  const onDragEnd = ({ active, over }) => {
    if (active.id !== over?.id) {
      // อัปเดต UI ก่อน
      const activeIndex = dataSource.findIndex(
        (record) => record.order === active.id,
      );
      const overIndex = dataSource.findIndex(
        (record) => record.order === over.id,
      );
      const newOrder = arrayMove(dataSource, activeIndex, overIndex);

      setDataSource(newOrder);
      setAllProvider(newOrder);

      // ส่งไป API
      const data_neworder = newOrder.map((item, index) => ({
        id: item.id,
        order: index + 1,
      }));

      apiauth
        .put(`api/game_provider/updateOrderOwnerProvider`, data_neworder)
        .then(() => {
          // get_allProvider();
        })
        .catch(() => {
          OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
        });
      setSelectedRowKeys([]); // clear selection หลัง drag
      setSelectedProviderIds([]);
    }
  };

  const handleUpdate = async () => {
    if (selectedProviderIds.length === 0) {
      OpenNotification({
        message: `${t("select_least_one_item")}`,
        type: 4,
      });
      return;
    }

    const groups = [
      {
        name: `${t("winrate_txt")}`,
        start: start_winrate,
        end: end_winrate,
        keys: ["start_winrate", "end_winrate"],
      },
      {
        name: `${t("spin_txt")}`,
        start: start_spin,
        end: end_spin,
        keys: ["start_spin", "end_spin"],
      },
      {
        name: `${t("multiply_txt")}`,
        start: start_multiply,
        end: end_multiply,
        keys: ["start_multiply", "end_multiply"],
      },
    ];

    const payload = { providerIds: selectedProviderIds };
    let hasAny = false;

    for (const g of groups) {
      const hasStart = g.start !== "";
      const hasEnd = g.end !== "";

      // ป้อนแค่ฝั่งเดียว → หยุด
      if (hasStart !== hasEnd) {
        OpenNotification({
          message: `${g.name}: ${t("please_enter_min_max")}`,
          type: 4,
        });
        return;
      }

      if (hasStart && hasEnd) {
        const s = parseFloat(g.start);
        const e = parseFloat(g.end);

        // start ต้องน้อยกว่า end
        if (s >= e) {
          OpenNotification({
            // message: `${g.name}: start (${s}) ต้องน้อยกว่า end (${e})`,
            message: `${g.name}:  (${s}) ${t("must_be_less")} (${e})`,
            type: 4,
          });
          return;
        }

        // ผ่านทุกเงื่อนไข → เพิ่มเฉพาะกลุ่มนี้ใน payload
        payload[g.keys[0]] = s;
        payload[g.keys[1]] = e;
        hasAny = true;
      }
      // ไม่ป้อนเลยทั้งคู่ → ข้ามกลุ่มนี้ ไม่ส่ง
    }

    if (!hasAny) {
      OpenNotification({
        message: `${t("enter_least_one_group")}`,
        type: 4,
      });
      return;
    }

    try {
      await apiauth.put(`api/game_provider/updateNumberOwnerProvider`, payload);
      OpenNotification({
        message: `${t("data_update_successfully")}`,
        type: 1,
      });
      clearForm();
      get_allProvider();
    } catch (err) {
      OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
    }
  };

  return (
    <div>
      <div
        className="p-3 lg:p-4"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--line)",
          borderRadius: 10,
          marginBottom: 16,
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Header */}
          <div className="min-w-[200px] flex items-center justify-between lg:block">
            <h2
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "var(--ink-900)",
                margin: 0,
              }}
            >
              {t("edit_multiple_fields")}
            </h2>
            {/* ปุ่มโชว์/ซ่อน เฉพาะ mobile */}
            <span className="lg:hidden">
              <Button
                size="small"
                aria-expanded={showInputs}
                onClick={() => setShowInputs((prev) => !prev)}
              >
                {showInputs ? (
                  <>
                    <span>{t("hide_editor")}</span>
                    <UpOutlined aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <span>{t("show_editor")}</span>
                    <DownOutlined aria-hidden="true" />
                  </>
                )}
              </Button>
            </span>
          </div>

          {/* Inputs + Button — ซ่อนบน mobile ถ้า showInputs = false */}
          <div
            className={`${showInputs ? "flex" : "hidden"} lg:flex flex-col lg:flex-row lg:items-center gap-4 flex-1`}
          >
            {/* Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1">
              {/* Winrate */}
              <div style={groupBox}>
                <p style={groupLabel}>
                  {t("winrate_txt")} (%)
                </p>

                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={start_winrate}
                    maxLength={3}
                    onChange={
                      (e) => {
                        const value = e.target.value;

                        if (/^\d*$/.test(value)) {
                          const num = Number(value);

                          if (value === "" || (num >= 0 && num <= 100)) {
                            setStart_winrate(value);
                          }
                        }
                      }
                      // /^\d*$/.test(e.target.value) &&
                      // setStart_winrate(e.target.value)
                    }
                    className="num"
                    placeholder={t("min")}
                  />

                  {groupArrow}

                  <Input
                    type="text"
                    value={end_winrate}
                    maxLength={3}
                    onChange={
                      (e) => {
                        const value = e.target.value;

                        if (/^\d*$/.test(value)) {
                          const num = Number(value);

                          if (value === "" || (num >= 0 && num <= 100)) {
                            setEnd_winrate(value);
                          }
                        }
                      }
                      // /^\d*$/.test(e.target.value) &&
                      // setEnd_winrate(e.target.value)
                    }
                    className="num"
                    placeholder={t("max")}
                  />
                </div>
              </div>

              {/* Spin */}
              <div style={groupBox}>
                <p style={groupLabel}>
                  {t("spin_txt")} (%)
                </p>

                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={start_spin}
                    maxLength={3}
                    onChange={
                      (e) => {
                        const value = e.target.value;

                        if (/^\d*$/.test(value)) {
                          const num = Number(value);

                          if (value === "" || (num >= 0 && num <= 100)) {
                            setStart_spin(value);
                          }
                        }
                      }
                      // /^\d*$/.test(e.target.value) &&
                      // setStart_spin(e.target.value)
                    }
                    className="num"
                    placeholder={t("min")}
                  />

                  {groupArrow}

                  <Input
                    type="text"
                    value={end_spin}
                    maxLength={3}
                    onChange={
                      (e) => {
                        const value = e.target.value;

                        if (/^\d*$/.test(value)) {
                          const num = Number(value);

                          if (value === "" || (num >= 0 && num <= 100)) {
                            setEnd_spin(value);
                          }
                        }
                      }
                      // /^\d*$/.test(e.target.value) && setEnd_spin(e.target.value)
                    }
                    className="num"
                    placeholder={t("max")}
                  />
                </div>
              </div>

              {/* Multiply */}
              <div style={groupBox}>
                <p style={groupLabel}>
                  {t("multiply_txt")} (x)
                </p>

                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={start_multiply}
                    maxLength={6}
                    onChange={(e) =>
                      /^\d*$/.test(e.target.value) &&
                      setStart_multiply(e.target.value)
                    }
                    className="num"
                    placeholder={t("min")}
                  />

                  {groupArrow}

                  <Input
                    type="text"
                    value={end_multiply}
                    maxLength={6}
                    onChange={(e) =>
                      /^\d*$/.test(e.target.value) &&
                      setEnd_multiply(e.target.value)
                    }
                    className="num"
                    placeholder={t("max")}
                  />
                </div>
              </div>
            </div>

            {/* Button */}
            <div className="flex items-center">
              <Button
                type="primary"
                onClick={handleUpdate}
                disabled={readOnly()}
                style={{ whiteSpace: "nowrap" }}
              >
                {t("edit_all")}
              </Button>
            </div>
          </div>
          {/* end mobile collapse wrapper */}
        </div>
      </div>
      <PageToolbar
        hint={
          <KeywordHint
            text={t("use_keyword_bonustime")}
            keyword="BONUSTIME"
          />
        }
      />
      <DndContext modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
        <SortableContext
          items={dataSource.map((i) => i.order)}
          strategy={verticalListSortingStrategy}
        >
          <Table
            className="custom-table-checkbox"
            rowKey="order"
            rowSelection={rowSelection}
            scroll={{
              x: 800,
            }}
            components={{
              body: {
                row: Row,
              },
            }}
            pagination={false}
            columns={columns}
            dataSource={dataSource}
            loading={loading}
          />
        </SortableContext>
      </DndContext>
    </div>
  );
};
export default Game;
