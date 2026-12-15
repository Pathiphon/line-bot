import React, { useContext, useMemo, useState, useEffect } from "react";
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  HolderOutlined,
  PlusOutlined,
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
import { Button } from "antd";
import Table from "../../../ui/SkTable";
import AddCampModal from "./AddCampModal";
import API_URL from "../../../config/api";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import OpenNotification from "../../../Toast/OpenNotification";
import config from "../../../config/configapi";
import imageEmpty from "../../../image/emptyimg.png";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { useTranslation } from "react-i18next";
import apiauth from "../../../config/apiauth";
import PageToolbar from "../../../ui/PageToolbar";
const RowContext = React.createContext({});

// Looks like a small default button; stays a router <Link> so navigation is unchanged.
const viewLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  height: 32,
  padding: "0 12px",
  border: "1px solid var(--line)",
  borderRadius: 8,
  background: "var(--surface)",
  color: "var(--ink-900)",
  fontWeight: 500,
  whiteSpace: "nowrap",
  textDecoration: "none",
};

const DragHandle = () => {
  const { setActivatorNodeRef, listeners } = useContext(RowContext);
  return (
    <Button
      type="text"
      size="small"
      aria-label="ลากเพื่อจัดลำดับ"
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

const Provider = () => {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [allProvider, setAllProvider] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState(allProvider);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [getId, setGetId] = useState(null);

  useEffect(() => {
    get_allProvider();
  }, []);

  const get_allProvider = async () => {
    setLoading(true);
    await apiauth
      .get(`api/game_provider/allProviderAdmin`)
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
  const columns = [
    {
      key: "sort",
      align: "center",
      width: 80,
      render: () => <DragHandle />,
    },
    {
      title: `${t("no_number")}`,
      dataIndex: "order",
      width: "5%",
      render: (order) => <span className="lb-kbd num">{order}</span>,
    },
    {
      title: `${t("icon")}`,
      dataIndex: "img_provider",
      render: (img_provider, record) => (
        <LazyLoadImage
          alt={record.provider_name}
          className="h-16 object-contain m-0 rounded-md"
          src={
            `${URL_HOST}${img_provider}` !== null
              ? `${URL_HOST}${img_provider}`
              : null && img_provider !== null
                ? `${URL_HOST}${img_provider}`
                : imageEmpty
          }
          onError={({ currentTarget }) => {
            currentTarget.onerror =
              `${URL_HOST}${img_provider}` !== null
                ? `${URL_HOST}${img_provider}`
                : null; // prevents looping
            currentTarget.src = imageEmpty;
          }}
        />
      ),
    },
    {
      title: `${t("game_camp_name")}`,
      dataIndex: "provider_name",
      render: (provider_name) => (
        <span className="block truncate" style={{ fontWeight: 600 }}>
          {provider_name}
        </span>
      ),
    },
    {
      title: `${t("status")}`,
      dataIndex: "status",
      render: (status) => (
        <>
          {status === 0 ? (
            <span className="lb-tag lb-tag--live">เปิด</span>
          ) : (
            <span className="lb-tag">ปิด</span>
          )}
        </>
      ),
    },
    {
      title: `${t("total_games")}`,
      dataIndex: "id",
      width: "15%",
      render: (id, allProvider) => (
        <div className="flex items-center justify-between" style={{ gap: 12 }}>
          <span className="num">{allProvider.games_count ?? 0}</span>
          <Link style={viewLinkStyle} to={`/admin/provider/${id}`}>
            <EyeOutlined aria-hidden="true" />
            {t("view_all")}
          </Link>
        </div>
      ),
    },
    {
      title: `${t("management")}`,
      dataIndex: "id",
      width: "15%",
      render: (id, allProvider) => (
        <div className="lb-row-actions">
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => showModalProviderEdit(id)}
          >
            {t("edit")}
          </Button>
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            aria-label={`ลบ ${allProvider.provider_name}`}
            onClick={() => showDeleteConfirm(id, allProvider)}
          />
        </div>
      ),
    },
  ];

  const showDeleteConfirm = (id, provider) => {
    Swal.fire({
      title: `${t("confirm_delete_this_camp")}`,
      text: provider.provider_name,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        await apiauth.delete(`api/game_provider/deleteProvider/${id}`)
          .then(async () => {
            // The server removes the provider's picture (and its games' pictures) with it.
            get_allProvider();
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


  const onDragEnd = ({ active, over }) => {
    if (active.id !== over?.id) {
      setDataSource((prevState) => {
        const activeIndex = prevState.findIndex(
          (record) => record.order === active?.id,
        );
        const overIndex = prevState.findIndex(
          (record) => record.order === over?.id,
        );
        return arrayMove(prevState, activeIndex, overIndex);
      });

      setAllProvider(async (prevState) => {
        const activeIndex = prevState.findIndex(
          (record) => record.order === active.id,
        );
        const overIndex = prevState.findIndex(
          (record) => record.order === over.id,
        );
        const newOrder = arrayMove(prevState, activeIndex, overIndex);
        const data_neworder = newOrder.map((item, index) => ({
          // ...item,
          id: item.id,
          order: index + 1,
        }));
        await apiauth.put(`api/game_provider/updateOrderProvider`, data_neworder)
          .then((res) => {
            get_allProvider();
          })
          .catch((err) => {
            OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
          });
      });
    }
  };
  const showModal = () => {
    setIsModalVisible(!isModalVisible);
    if (isModalVisible === true) {
      setGetId(null);
    }
  };
  const showModalProviderEdit = (id) => {
    setGetId(id);
    setIsModalVisible(!isModalVisible);
  };

  return (
    <div>
      {isModalVisible ? (
        <AddCampModal
          isModalVisible={isModalVisible}
          showModal={showModal}
          get_allProvider={get_allProvider}
          allProvider={allProvider}
          getId={getId}
        />
      ) : (
        <></>
      )}
      <PageToolbar
        hint={
          <>
            ค่ายเกมทั้งหมด{" "}
            <b className="num" style={{ color: "var(--ink-900)" }}>
              {dataSource.length}
            </b>
            {" · "}ลาก <HolderOutlined aria-hidden="true" /> เพื่อจัดลำดับ
          </>
        }
      >
        <Button type="primary" icon={<PlusOutlined />} onClick={showModal}>
          {t("add_game_camps")}
        </Button>
      </PageToolbar>
      <DndContext modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
        <SortableContext
          items={dataSource.map((i) => i.order)}
          strategy={verticalListSortingStrategy}
        >
          <Table
            rowKey="order"
            scroll={{
              x: 800,
            }}
            components={TABLE_COMPONENTS}
             pagination={{ pageSize:100 }}
            columns={columns}
            dataSource={dataSource}
            locale={{
              emptyText: <div className="lb-empty">ยังไม่มีค่ายเกม</div>,
            }}
            loading={loading}
          />
        </SortableContext>
      </DndContext>
    </div>
  );
};
export default Provider;
