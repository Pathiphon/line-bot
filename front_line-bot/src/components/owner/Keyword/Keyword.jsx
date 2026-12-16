import React, { useContext, useMemo, useState, useEffect } from "react";
import apiauth from "../../../config/owner/apiauth";
import {
  HolderOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import config from "../../../config/configapi";
import imageEmpty from "../../../image/emptyimg.png";
import { Button, Badge, Switch, Input } from "antd";
import Table from "../../../ui/SkTable";
import OpenNotification from "../../../Toast/OpenNotification";
import { useTranslation } from "react-i18next";
import { LazyLoadImage } from "react-lazy-load-image-component";
import AddKeyword from "./AddKeyword";
import { overPlanIds, OverPlanNote } from "../../../ui/overPlan";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import PageToolbar, { readOnly } from "../../../ui/PageToolbar";
import { getLimit } from "../../../config/owner/subscriptionLimits";

import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DndContext } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { useCookies } from "react-cookie";

const RowContext = React.createContext({});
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

// A sortable table row. Defined once at module level: a component created inside another one is a
// new type on every render, so the table would unmount and remount every row (images reload).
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
const TABLE_COMPONENTS = { body: { row: Row } };

export default function Keyword() {
  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [allKeyword, setAllKeyword] = useState([]);
  const [allKeywordBackup, setAllKeywordBackup] = useState([]);
  const [loading, setLoading] = useState(true);
  const [getId, setGetId] = useState(null);
  const [inputSearch, setInputSearch] = useState("");
  const [isModalKeyword, setIsModalKeyword] = useState(false);
  const [cookies] = useCookies([TOKEN_KEY_OWNER]);
  const ownerCK = cookies[TOKEN_KEY_OWNER];

  const limit = getLimit("keyword_limit", ownerCK.subscription_status);


  // Open keywords the bot does not answer, because the plan covers fewer.
  const over = overPlanIds(allKeyword, limit);
  const openCount = allKeyword.filter((k) => k.status === 0).length;

  const onDragEnd = ({ active, over }) => {
    if (over && active.id !== over.id) {
      // Moved within the whole list, also while a search shows only part of it.
      const activeIndex = allKeyword.findIndex(
        (record) => record.id === active.id,
      );
      const overIndex = allKeyword.findIndex(
        (record) => record.id === over.id,
      );
      const newOrder = arrayMove(allKeyword, activeIndex, overIndex).map(
        (item, index) => ({ ...item, order: index + 1 }),
      );
      const shown = new Set(allKeywordBackup.map((item) => item.id));

      setAllKeyword(newOrder);
      setAllKeywordBackup(newOrder.filter((item) => shown.has(item.id)));

      const data_neworder = newOrder.map((item, index) => ({
        id: item.id,
        order: index + 1,
      }));
      // console.log(data_neworder);

      apiauth
        .put(`api/keyword/updateOrderOwnerKeyword`, data_neworder)
        .then((res) => {
          // get_AllKeyword();
        })
        .catch((err) => {
          OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
        });
    }
  };

  useEffect(() => {
    get_AllKeyword();
  }, []);

  const get_AllKeyword = async () => {
    setAllKeyword([]);
    setAllKeywordBackup([]);
    setLoading(true);
    await apiauth
      .get(`api/keyword/allKeyword/${ownerId}`)
      .then((res) => {
        const getalluser = res.data;
        if (getalluser.length !== 0) {
          setAllKeyword(getalluser);
          setAllKeywordBackup(getalluser);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoading(false);
  };

  const showModalKeyword = () => {
    setIsModalKeyword(!isModalKeyword);
    if (isModalKeyword === true) {
      setGetId(null);
    }
  };
  const showModalKeywordEdit = (id) => {
    setGetId(id);
    setIsModalKeyword(!isModalKeyword);
  };

  const showDeleteConfirm = (id, data) => {
    Swal.fire({
      title: `ยืนยันลบ Keyword นี้`,
      text: data,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e5484d",
      cancelButtonColor: "#5b6b81",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        await apiauth
          .delete(`api/keyword/deleteKeyword/${id}`)
          .then(() => {
            OpenNotification({
              message: `${t("deleted_successfully")}`,
              type: 1,
            });
          })
          .catch((err) => {
            OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
          });
        get_AllKeyword();
      }
    });
  };

  const ChangeStatus = async (status, id) => {
    const newStatus = status === 0 ? 1 : 0; // toggle 0↔1

    // 1. อัปเดต UI ทันที ไม่ต้องรอ API
    const put = (value) => (prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: value } : item));
    setAllKeyword(put(newStatus));
    setAllKeywordBackup(put(newStatus));

    try {
      // 2. ส่งไป API เฉพาะ id นั้น
      await apiauth.put(`api/keyword/updateStatusOwnerKeyword/${id}`, {
        status: newStatus,
      });
    } catch (err) {
      // 3. ถ้า API fail → rollback กลับค่าเดิม
      setAllKeyword(put(status));
      setAllKeywordBackup(put(status));
      OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
    }
  };

  const columns_allKeyword = [
    {
      key: "sort",
      align: "center",
      width: 80,
      render: () => <DragHandle />,
      responsive: ["md"],
    },
    {
      title: `${t("no_number")}`,
      width: "5%",
      render: (_, record, index) => (
        <span
          className="lb-kbd num"
          style={{ minWidth: 28, display: "inline-block", textAlign: "center" }}
        >
          {index + 1}
        </span>
      ),
    },

    {
      title: `${t("keyword")}`,
      dataIndex: "keyword",
      width: "15%",
      align: "center",

      render: (keyword) => (
        <p
          className="my-auto px-2"
          style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)" }}
        >
          {keyword}
        </p>
      ),
    },
    {
      title: `${t("reply_message")}`,
      dataIndex: "content",
      render: (content) => (
        <textarea
          className="max-h-48 w-full border-0 bg-transparent"
          style={{
            fontSize: 13,
            lineHeight: 1.55,
            color: "var(--ink-900)",
            padding: "0 8px",
            resize: "none",
          }}
          value={content}
          disabled
        ></textarea>
      ),
    },
    {
      title: `${t("status")}`,
      dataIndex: "status",
      width: "5%",
      align: "center",
      render: (status, allKeyword) => (
        // <div className="flex justify-start align-middle">
        //   {status === 0 ? (
        //     <CheckCircleIcon className="text-green-600 scale-75" />
        //   ) : (
        //     <CancelIcon className="text-red-600  scale-75" />
        //   )}
        //   <p className="ml-1">
        //     {status === 0 ? `${t("enable")}` : `${t("disable")}`}
        //   </p>
        // </div>
        <div className="lb-over-cell">
          <Switch
            checkedChildren={t("enable")}
            unCheckedChildren={t("disable")}
            checked={status === 0 ? true : false}
            onChange={() => ChangeStatus(status, allKeyword.id)}
          />
          {over.includes(allKeyword.id) && (
            <span className="lb-tag lb-tag--amber">
              {t("over_tag_keyword")}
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
      width: "15%",
      render: (id, allKeyword) => (
        <div className="lb-row-actions" style={{ alignItems: "center" }}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => showModalKeywordEdit(id)}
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
            onClick={() => showDeleteConfirm(id, allKeyword.keyword)}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      {isModalKeyword ? (
        <AddKeyword
          isModalKeyword={isModalKeyword}
          showModalKeyword={showModalKeyword}
          get_AllKeyword={get_AllKeyword}
          allKeyword={allKeywordBackup}
          getId={getId}
        />
      ) : (
        <></>
      )}
      <PageToolbar
        meter={{
          label: t("keyword"),
          used: allKeyword.length,
          limit: limit,
        }}
      >
        <Input
          name="password"
          id="outlined-textarea"
          autoComplete="off"
          placeholder={`${t("keyword")} / ${t("content")}`}
          aria-label={`${t("keyword")} / ${t("content")}`}
          prefix={
            <SearchOutlined
              aria-hidden="true"
              style={{ color: "var(--ink-400)" }}
            />
          }
          style={{ width: 260, maxWidth: "100%" }}
          value={inputSearch}
          onChange={(e) => {
            const currValue = e.target.value;
            setInputSearch(currValue);
            const filteredData = allKeyword.filter(
              (entry) =>
                entry.keyword
                  .toLowerCase()
                  .includes(currValue.toLowerCase()) ||
                entry.content.toLowerCase().includes(currValue.toLowerCase()),
            );
            setAllKeywordBackup(filteredData);
          }}
        />
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={showModalKeyword}
          disabled={allKeyword.length >= limit || readOnly()}
        >
          {t("addkeyword")}
        </Button>
      </PageToolbar>
      {over.length > 0 && (
        <OverPlanNote>
          {t("over_note_keyword", { open: openCount, limit })}
        </OverPlanNote>
      )}
      <DndContext modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
        <SortableContext
          items={allKeywordBackup.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <Table
            rowKey="id"
            scroll={{
              x: 800,
            }}
            components={TABLE_COMPONENTS}
            className="table-striped-rows"
            pagination={false}
            columns={columns_allKeyword}
            dataSource={allKeywordBackup}
            loading={loading}
          />
        </SortableContext>
      </DndContext>
    </div>
  );
}
