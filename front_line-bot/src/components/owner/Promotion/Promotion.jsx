import React, { useCallback, useContext, useMemo, useState, useEffect } from "react";
import apiauth from "../../../config/owner/apiauth";
import {
  HolderOutlined,
  EditOutlined,
  DeleteOutlined,
  MobileOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import Swal from "sweetalert2";
import config from "../../../config/configapi";
import imageEmpty from "../../../image/emptyimg.png";
import { Button, Switch } from "antd";
import Table from "../../../ui/SkTable";
import OpenNotification from "../../../Toast/OpenNotification";
import { useTranslation } from "react-i18next";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import PageToolbar, { readOnly } from "../../../ui/PageToolbar";

import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DndContext } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import AddPromotion from "./AddPromotion";
import PromotionChat from "./PromotionChat";
import { useCopy } from "../../../ui/copy";
import { overPlanIds, OverPlanNote } from "../../../ui/overPlan";
import { getLimit } from "../../../config/owner/subscriptionLimits";
import { useCookies } from "react-cookie";

// One LINE message holds ten promotion cards, whatever the plan allows.
const CARDS_PER_MESSAGE = 10;

const RowContext = React.createContext({});

// A translated hint whose quoted LINE keyword is shown as a key chip.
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

// The numbers the server will store for this order.
const renumber = (list) => list.map((item, i) => ({ ...item, order: i + 1 }));

export default function Promotion() {
  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [allPromotion, setAllPromotion] = useState([]);
  const [allPromotionBackup, setAllPromotionBackup] = useState([]);
  const [loading, setLoading] = useState(true);
  const [getId, setGetId] = useState(null);
  const [isModalPromotion, setIsModalPromotion] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [editingOrderValue, setEditingOrderValue] = useState("");
  // The chat beside the list: the shop, the promotion to bring into view, and the panel on small screens.
  const { c } = useCopy();
  const [owner, setOwner] = useState(null);
  const [at, setAt] = useState(null);
  const [phone, setPhone] = useState(false);
  const closePhone = useCallback(() => setPhone(false), []);

  const [cookies] = useCookies([TOKEN_KEY_OWNER]);
  const ownerCK = cookies[TOKEN_KEY_OWNER];

  const limit = getLimit("promotion_limit", ownerCK.subscription_status);

  // Open promotions that are not sent, because the plan or one LINE message covers fewer.
  const sendable = Math.min(limit, CARDS_PER_MESSAGE);
  const over = overPlanIds(allPromotionBackup, sendable);
  const openCount = allPromotionBackup.filter((p) => p.status === 0).length;
  const byPlan = limit <= CARDS_PER_MESSAGE;
  const sent = allPromotionBackup.filter((p) => p.status === 0 && !over.includes(p.id));
  // Pressing a row anywhere but its controls shows that card in the chat.
  const onRow = (record) => ({
    onClick: (e) => !e.target.closest("button,input,[title]") && setAt({ id: record.id }),
  });

  const onDragEnd = ({ active, over }) => {
    if (over && active.id !== over.id) {
      const activeIndex = allPromotionBackup.findIndex(
        (record) => record.id === active.id,
      );
      const overIndex = allPromotionBackup.findIndex(
        (record) => record.id === over.id,
      );
      const newOrder = renumber(
        arrayMove(allPromotionBackup, activeIndex, overIndex),
      );

      setAllPromotion(newOrder);
      setAllPromotionBackup(newOrder);

      const data_neworder = newOrder.map((item, index) => ({
        id: item.id,
        order: index + 1,
      }));

      apiauth
        .put(`api/promotion/updateOrderOwnerPromotion`, data_neworder)
        .then((res) => {
          // get_AllPromotion();
        })
        .catch((err) => {
          OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
        });
    }
  };

  useEffect(() => {
    get_AllPromotion();
    apiauth
      .get("api/game_provider/previewOwner")
      .then((res) => setOwner(res.data))
      .catch(() => setOwner({}));
  }, []);

  const get_AllPromotion = async () => {
    setAllPromotion([]);
    setAllPromotionBackup([]);
    setLoading(true);
    await apiauth
      .get(`api/promotion/getallpromotionOwner/${ownerId}`)
      .then((res) => {
        const getalluser = res.data;
        if (getalluser.length !== 0) {
          setAllPromotion(getalluser);
          setAllPromotionBackup(getalluser);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoading(false);
  };

  const showModalPromotion = () => {
    setIsModalPromotion(!isModalPromotion);
    if (isModalPromotion === true) {
      setGetId(null);
    }
  };
  const showModalPromotionEdit = (id) => {
    setGetId(id);
    setIsModalPromotion(!isModalPromotion);
  };

  const showDeleteConfirm = (id, data, index) => {
    Swal.fire({
      title: `${t("confirm_dele_this_promotion")}`,
      text: `${t("no_number")} ${index}`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e5484d",
      cancelButtonColor: "#5b6b81",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        await apiauth
          .delete(`api/promotion/deletePromotion/${id}`)
          .then(async () => {
            // The server removes the promotion's picture with it.
            get_AllPromotion();
            OpenNotification({
              message: `${t("deleted_successfully")}`,
              type: 1,
            });
          })
          .catch((err) => {
            OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
          });
      }
    });
  };

  const handleOrderCommit = (record, newOrderStr) => {
    const newOrder = parseInt(newOrderStr, 10);
    const total = allPromotionBackup.length;
    if (!newOrderStr || isNaN(newOrder) || newOrder < 1 || newOrder > total) {
      setEditingOrderId(null);
      setEditingOrderValue("");
      return;
    }

    const currentIndex = allPromotionBackup.findIndex(
      (r) => r.order === record.order,
    );
    const targetIndex = newOrder - 1;

    if (currentIndex === targetIndex) {
      setEditingOrderId(null);
      setEditingOrderValue("");
      return;
    }

    const reordered = renumber(
      arrayMove(allPromotionBackup, currentIndex, targetIndex),
    );
    setAllPromotion(reordered);
    setAllPromotionBackup(reordered);
    setEditingOrderId(null);
    setEditingOrderValue("");

    const data_neworder = reordered.map((item, index) => ({
      id: item.id,
      order: index + 1,
    }));

    apiauth
      .put(`api/promotion/updateOrderOwnerPromotion`, data_neworder)
      .catch(() => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  const columns_allKeyword = [
    {
      key: "sort",
      align: "center",
      width: 44,
      render: () => <DragHandle />,
      responsive: ["md"],
    },
    {
      title: `${t("no_number")}`,
      align: "center",
      width: 64,
      render: (_, record, index) => {
        const isEditing = editingOrderId === record.order;
        return isEditing ? (
          <input
            autoFocus
            type="number"
            min={1}
            max={allPromotionBackup.length}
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
      title: `${t("image")}`,
      dataIndex: "img_promotion",
      width: 116,

      render: (img_promotion) => (
        <LazyLoadImage
          className="h-24 object-contain m-0 rounded-md"
          alt=""
          src={
            `${URL_HOST}${img_promotion}` !== null
              ? `${URL_HOST}${img_promotion}`
              : null && img_promotion !== null
                ? `${URL_HOST}${img_promotion}`
                : imageEmpty
          }
          onError={({ currentTarget }) => {
            currentTarget.onerror =
              `${URL_HOST}${img_promotion}` !== null
                ? `${URL_HOST}${img_promotion}`
                : null; // prevents looping
            currentTarget.src = imageEmpty;
          }}
        />
      ),
    },
    {
      title: `${t("reply_message")}`,
      dataIndex: "content_txt",
      render: (content_txt) => (
        <div
          style={{
            maxHeight: 102,
            overflow: "auto",
            fontSize: 13,
            lineHeight: 1.55,
            padding: "0 8px",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
          }}
        >
          {content_txt}
        </div>
      ),
    },
    {
      title: `${t("status")}`,
      dataIndex: "status",
      width: 92,
      align: "center",
      render: (status, allPromotion) => (
        <div className="lb-over-cell">
          <Switch
            checkedChildren={t("enable")}
            unCheckedChildren={t("disable")}
            checked={status === 0 ? true : false}
            onChange={() => ChangeStatus(status, allPromotion.id)}
          />
          {over.includes(allPromotion.id) && (
            <span className="lb-tag lb-tag--amber">
              {t(byPlan ? "over_tag_promotion" : "over_tag_line")}
            </span>
          )}
        </div>
      ),
    },

    {
      title: `${t("management")}`,
      align: "center",
      dataIndex: "id",
      key: "id",
      width: 136,
      render: (id, allPromotion, index) => (
        <div className="lb-row-actions" style={{ alignItems: "center" }}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => showModalPromotionEdit(id)}
          >
            {t("edit")}
          </Button>
          <Button
            size="small"
            type="text"
            danger
            icon={<DeleteOutlined />}
            aria-label={t("delete")}
            disabled={readOnly()}
            onClick={() => showDeleteConfirm(id, allPromotion, index + 1)}
          />
        </div>
      ),
    },
  ];

  const ChangeStatus = async (status, id) => {
    const newStatus = status === 0 ? 1 : 0; // toggle 0↔1
    if (newStatus === 0) setAt({ id });

    // 1. อัปเดต UI ทันที ไม่ต้องรอ API
    setAllPromotionBackup((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: newStatus } : item,
      ),
    );

    try {
      // 2. ส่งไป API เฉพาะ id นั้น
      await apiauth.put(`api/promotion/updateStatusOwnerPromotion/${id}`, {
        status: newStatus,
      });
    } catch (err) {
      // 3. ถ้า API fail → rollback กลับค่าเดิม
      setAllPromotionBackup((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: status } : item,
        ),
      );
      OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
    }
  };
  return (
    <div className="lb-gp lb-kw lb-pr">
      <div className="lb-panel lb-pr-list">
        {isModalPromotion ? (
          <AddPromotion
            isModalPromotion={isModalPromotion}
            showModalPromotion={showModalPromotion}
            get_AllPromotion={get_AllPromotion}
            allPromotion={allPromotionBackup}
            getId={getId}
          />
        ) : (
          <></>
        )}
        <PageToolbar
          meter={{
            label: t("promotion"),
            used: allPromotion.length,
            limit: limit,
          }}
          hint={
            <KeywordHint
              text={t("use_keyword_promotion")}
              keyword="PROMOTION"
            />
          }
        >
          <Button className="lb-gp-see" icon={<MobileOutlined />} onClick={() => setPhone(true)}>
            {c("kw_see")}
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={showModalPromotion}
            disabled={allPromotion.length >= limit || readOnly()}
          >
            {t("add")} {t("promotion")}
          </Button>
        </PageToolbar>
        {over.length > 0 && (
          <OverPlanNote>
            {t(byPlan ? "over_note_promotion" : "over_note_line", {
              open: openCount,
              limit: sendable,
            })}
          </OverPlanNote>
        )}
        <DndContext modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
          <SortableContext
            items={allPromotionBackup.map((i) => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <Table
              rowKey="id"
              scroll={{
                x: 560,
              }}
              components={{
                body: {
                  row: Row,
                },
              }}
              className="table-striped-rows"
              pagination={false}
              columns={columns_allKeyword}
              dataSource={allPromotionBackup}
              loading={loading}
              onRow={onRow}
            />
          </SortableContext>
        </DndContext>
      </div>
      <PromotionChat owner={owner} items={loading ? null : sent} at={at} open={phone} onClose={closePhone} />
    </div>
  );
}
