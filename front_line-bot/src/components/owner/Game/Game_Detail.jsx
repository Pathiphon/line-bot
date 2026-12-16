import React, { useContext, useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  HolderOutlined,
  ArrowRightOutlined,
  ArrowLeftOutlined,
  UpOutlined,
  DownOutlined,
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  AppstoreOutlined,
  TrophyOutlined,
  ClockCircleOutlined,
  FireOutlined,
} from "@ant-design/icons";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useTranslation } from "react-i18next";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import Cookies from "js-cookie";
import imageEmpty from "../../../image/emptyimg.png";
import config from "../../../config/configapi";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { Skeleton, Switch, Button, Input } from "antd";
import Table from "../../../ui/SkTable";
import Modal_Game from "./Modal_Game";
import Modal_GameSchedule from "./Modal_GameSchedule";
import dayjs from "dayjs";
import { DndContext } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import PageToolbar, { readOnly } from "../../../ui/PageToolbar";
import { overPlanIds, OverPlanNote } from "../../../ui/overPlan";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";

import { useCookies } from "react-cookie";
import Swal from "sweetalert2";
import {
  getLimit,
  hasFeature,
} from "../../../config/owner/subscriptionLimits";

const RowContext = React.createContext({});
const ProviderImage = React.memo(({ src, fallback, alt }) => {
  return (
    <LazyLoadImage
      className="h-16 object-contain m-0 rounded-md "
      alt={alt || ""}
      src={src || fallback}
      onError={({ currentTarget }) => {
        currentTarget.onerror = null; // ป้องกัน loop
        currentTarget.src = fallback;
      }}
    />
  );
});
const DragHandle = React.memo(() => {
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
});
const GameImage = React.memo(({ src, fallback, alt }) => {
  return (
    <LazyLoadImage
      className="h-10 lg:h-16 object-contain m-0 rounded-md mx-auto"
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

const cardBox = {
  background: "var(--surface)",
  border: "1px solid var(--line)",
  borderRadius: 10,
  marginBottom: 16,
};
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
const sectionTitle = {
  fontSize: 15,
  fontWeight: 600,
  color: "var(--ink-900)",
  margin: 0,
};
// muted arrow between the min and max inputs
const groupArrow = <ArrowRightOutlined
  aria-hidden="true"
  style={{ fontSize: 12, color: "var(--ink-400)", flex: "none" }}
/>;
const thumbTile = {
  padding: 4,
  background: "var(--surface-sunk)",
  border: "1px solid var(--line-soft)",
  borderRadius: 8,
};

export default function Game_Detail() {
  let { providerSettingId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  // const tokenAPI = Cookies.get(`${TOKEN_KEY_OWNER}_APIKEY`);
  const [cookies] = useCookies([TOKEN_KEY_OWNER]);
  const ownerCK = cookies[TOKEN_KEY_OWNER];
  const [onePriver, setOneProvider] = useState({});
  const [start_winrate, setStart_winrate] = useState("");
  const [end_winrate, setEnd_winrate] = useState("");
  const [start_spin, setStart_spin] = useState("");
  const [end_spin, setEnd_spin] = useState("");
  const [start_multiply, setStart_multiply] = useState("");
  const [end_multiply, setEnd_multiply] = useState("");
  const [loading, setLoading] = useState(true);

  const [isModalGame, setIsModalGame] = useState(false);
  const [isModalGameTime, setIsModalGameTime] = useState(false);
  const [allGame, setAllGame] = useState([]);
  const [allGameTime, setAllGameTime] = useState([]);
  const [dataSource, setDataSource] = useState(allGameTime);
  const [selectedProviderIds, setSelectedProviderIds] = useState([]);
  const [oneGameTimeData, setOneGameTimeData] = useState(null);
  const [showInputs, setShowInputs] = useState(false);

  const limit = getLimit("gameTime_limit", ownerCK.subscription_status);
  // Open game times of this provider the bot does not use, because the plan covers fewer.
  const overTimes = overPlanIds(allGameTime, limit);
  const openTimes = allGameTime.filter((g) => g.status === 0).length;

  // First load: the provider setting, the picked games and the game times all need only
  // providerSettingId, so they are fetched together (the game list follows the provider).
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([
        get_OneProvider({ withGames: true }),
        ...(hasFeature("gameTime") ? [GetOwnerGameSetting(), GetOwnerGameTime()] : []),
      ]);
      setLoading(false);
    };
    load();
  }, []);

  const get_OneProvider = async ({ withGames = false } = {}) => {
    await apiauth
      .post(`api/game_provider/GetOneProviderOwner/${providerSettingId}`)
      .then(async (res) => {
        const getOneProvider = res.data || {};
        setStart_winrate(getOneProvider.start_winrate);
        setEnd_winrate(getOneProvider.end_winrate);
        setStart_spin(getOneProvider.start_spin);
        setEnd_spin(getOneProvider.end_spin);
        setStart_multiply(getOneProvider.start_multiply);
        setEnd_multiply(getOneProvider.end_multiply);

        setOneProvider(getOneProvider);
        if (withGames && getOneProvider.providerId) await get_AllGame(getOneProvider.providerId);
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const get_AllGame = async (providerId) => {
    await apiauth
      .get(`api/game/allGameOwner/${providerId}`)
      .then((res) => {
        const getAllGame = res.data;
        if (getAllGame.length !== 0) setAllGame(getAllGame);
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  const updateNumber = async () => {
    if (
      start_winrate >= end_winrate ||
      start_spin >= end_spin ||
      start_multiply >= end_multiply ||
      start_winrate === "" ||
      end_winrate === "" ||
      start_spin === "" ||
      end_spin === "" ||
      start_multiply === "" ||
      end_multiply === ""
    ) {
      OpenNotification({ message: `${t("enter_correct_num")}`, type: 4 });
      return;
    }
    await apiauth
      .put(
        `api/game_provider/updateNumberProviderByOwner/${providerSettingId}`,
        {
          start_winrate: start_winrate,
          end_winrate: end_winrate,
          start_spin: start_spin,
          end_spin: end_spin,
          start_multiply: start_multiply,
          end_multiply: end_multiply,
        },
      )
      .then((res) => {
        OpenNotification({
          message: `${t("data_update_successfully")}`,
          type: 1,
        });
        get_OneProvider();
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const showModalGame = () => {
    setIsModalGame(!isModalGame);
  };
  const showModalGameTime = (oneGameTimeId) => {
    if (oneGameTimeId !== null) {
      const found = allGameTime.find((item) => item.id === oneGameTimeId); // หา object จาก array

      setOneGameTimeData(found ?? null);
    } else {
      setOneGameTimeData(null);
    }
    setIsModalGameTime(!isModalGameTime);
  };

  const GetOwnerGameSetting = async () => {
    setSelectedProviderIds([]);
    await apiauth
      .get(`api/game_provider/getOwnerGameSetting/${providerSettingId}`)
      .then((res) => {
        const getOwnergame = res.data;
        if (getOwnergame.length > 0) {
          setSelectedProviderIds(getOwnergame);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const GetOwnerGameTime = async () => {
    setAllGameTime([]);
    setDataSource([]);
    await apiauth
      .get(`api/owner_game_time/getAllGameTime/${providerSettingId}`)
      .then((res) => {
        const getOwnergame = res.data;
        if (getOwnergame.length > 0) {
          setAllGameTime(getOwnergame);
          setDataSource(getOwnergame);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  const onSubmitGame = async (selectedProviderIds) => {
    await apiauth
      .post(`api/game_provider/crateOwnerGameSetting/${providerSettingId}`, {
        selectedProviderIds: selectedProviderIds,
      })
      .then((res) => {
        OpenNotification({
          message: `${t("data_update_successfully")}`,
          type: 1,
        });
        setIsModalGame(!isModalGame);
        GetOwnerGameSetting();
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const onSubmitGameTime = async (gameTimeData) => {
    await apiauth
      .post(`api/owner_game_time/crateOwnerGameTime`, {
        gameTimeData: gameTimeData,
      })
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        setIsModalGameTime(!isModalGameTime);
        GetOwnerGameTime();
      })
      .catch((err) => {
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
      },
      {
        title: `${t("no_number")}`,
        dataIndex: "order",
        width: "5%",
        render: (order, allGameTime, index) => (
          <span
            className="lb-kbd num"
            style={{ minWidth: 28, display: "inline-block", textAlign: "center" }}
          >
            {index + 1}
          </span>
        ),
      },
      {
        title: `${t("notify_message")}`,
        dataIndex: "name",
        width: "5%",
        render: (name) => (
          <p style={{ fontSize: 14, color: "var(--ink-900)", margin: 0 }}>
            {name}
          </p>
        ),
      },
      {
        title: `${t("time")}`,
        render: (_, allGameTime, index) => (
          <p
            className="num"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 14,
              fontWeight: 600,
              color: "var(--ink-900)",
              whiteSpace: "nowrap",
              margin: 0,
            }}
          >
            {allGameTime?.start_time
              ? dayjs(allGameTime.start_time, "HH:mm:ss").format("HH:mm")
              : null}
            <ArrowRightOutlined
              aria-hidden="true"
              style={{ fontSize: 11, color: "var(--ink-400)" }}
            />
            {allGameTime?.end_time
              ? dayjs(allGameTime.end_time, "HH:mm:ss").format("HH:mm")
              : null}
          </p>
        ),
      },

      {
        title: `${t("game")}`,
        width: "60%",
        render: (_, allGameTime, index) => (
          <div className="">
            {allGameTime.owner_game_schedules.length <= 0 ? (
              <p className="lb-muted" style={{ margin: 0 }}>
                {t("no_data")}
              </p>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {allGameTime.owner_game_schedules
                  .slice(0, 7)
                  .map((gameData, index) => (
                    <div
                      key={gameData.id ?? index}
                      className="py-1 text-center"
                      style={{
                        background: "var(--surface-sunk)",
                        border: "1px solid var(--line-soft)",
                        borderRadius: 6,
                      }}
                      key={index}
                    >
                      <GameImage
                        src={`${URL_HOST}${gameData.game.img_game}`}
                        fallback={imageEmpty}
                        alt={gameData?.game?.game_name}
                      />
                      <div
                        className="grid grid-cols-3 num"
                        style={{
                          fontSize: 10,
                          lineHeight: 1.3,
                          color: "var(--ink-500)",
                          marginTop: 2,
                        }}
                      >
                        <div
                          className="grid justify-center mx-auto text-center"
                          title={t("winrate_txt")}
                        >
                          <TrophyOutlined
                            aria-hidden="true"
                            style={{ color: "var(--ink-400)" }}
                          />
                          <p style={{ margin: 0 }}>{gameData.winrate}</p>
                        </div>
                        <div
                          className="grid justify-center mx-auto text-center"
                          title={t("spin_txt")}
                        >
                          <ClockCircleOutlined
                            aria-hidden="true"
                            style={{ color: "var(--ink-400)" }}
                          />
                          <p style={{ margin: 0 }}>{gameData.spin}</p>
                        </div>
                        <div
                          className="grid justify-center mx-auto text-center"
                          title={t("multiply_txt")}
                        >
                          <FireOutlined
                            aria-hidden="true"
                            style={{ color: "var(--ink-400)" }}
                          />
                          <p style={{ margin: 0 }}>{gameData.multiply}</p>
                        </div>
                      </div>
                    </div>
                  ))}

                {allGameTime.owner_game_schedules.length > 7 && (
                  <div
                    className="py-1 text-center flex items-center justify-center"
                    style={{
                      background: "var(--surface-sunk)",
                      border: "1px solid var(--line-soft)",
                      borderRadius: 6,
                    }}
                  >
                    <p
                      className="num"
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: "var(--ink-500)",
                        margin: 0,
                      }}
                    >
                      +{allGameTime.owner_game_schedules.length - 7}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        ),
      },
      {
        title: `${t("status")}`,
        dataIndex: "status",
        align: "center",
        render: (status, record) => (
          <div className="lb-over-cell">
            <Switch
              checkedChildren={t("enable")}
              unCheckedChildren={t("disable")}
              checked={status === 0 ? true : false}
              onChange={(checked) => {
                const newStatus = checked ? 0 : 1; // true=0, false=1

                const updated = dataSource.map((item) =>
                  item.id === record.id ? { ...item, status: newStatus } : item,
                );
                setDataSource(updated);
                setAllGameTime(updated);

                apiauth
                  .put(
                    `api/owner_game_time/UpdateStatusOwnerGameTime/${record.id}`,
                    {
                      status: newStatus,
                    },
                  )
                  .catch(() => {
                    OpenNotification({
                      message: `${t("an_error_occurred")}`,
                      type: 4,
                    });
                  });
              }}
              // style={{ backgroundColor: status === 0 ? "#269108" : "#d9d9d9" }}
            />
            {overTimes.includes(record.id) && (
              <span className="lb-tag lb-tag--amber">{t("over_tag_gameTime")}</span>
            )}
          </div>
        ),
      },

      {
        title: `${t("management")}`,
        dataIndex: "id",
        width: "15%",
        render: (id, allGameTime) => (
          <div className="lb-row-actions" style={{ alignItems: "center" }}>
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => showModalGameTime(allGameTime.id)}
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
              onClick={() => showDeleteConfirm(id, allGameTime)}
            />
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, URL_HOST, allGameTime, limit],
  );

  const columns_Basic = [
    {
      title: `${t("no_number")}`,

      width: 80,
      render: (_, allGame, index) => (
        <span
          className="lb-kbd num"
          style={{ minWidth: 28, display: "inline-block", textAlign: "center" }}
        >
          {index + 1}
        </span>
      ),
    },
    {
      title: `${t("image")}`,
      dataIndex: "img_game",
      key: "img_game",
      width: 120,
      high: 100,
      render: (img_game) => {
        const imageSrc = img_game ? `${URL_HOST}${img_game}` : imageEmpty;

        return img_game ? (
          <LazyLoadImage
            className="h-14 object-contain m-0 rounded-md -my-2"
            alt=""
            src={imageSrc}
            onError={({ currentTarget }) => {
              currentTarget.onerror = null; // กัน loop
              currentTarget.src = imageEmpty;
            }}
          />
        ) : (
          "-"
        );
      },
    },

    {
      title: `${t("game_name")}`,
      dataIndex: "game_name",
      key: "game_name",
      render: (game_name) => (
        <p
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: "var(--ink-900)",
            margin: 0,
          }}
        >
          {game_name}
        </p>
      ),
    },
  ];

  const onDragEnd = async ({ active, over }) => {
    if (active.id !== over?.id) {
      const activeIndex = dataSource.findIndex(
        (record) => record.order === active.id,
      );
      const overIndex = dataSource.findIndex(
        (record) => record.order === over.id,
      );

      const newOrder = arrayMove(dataSource, activeIndex, overIndex);

      // อัปเดต UI ทันที (reassign order ตาม index ใหม่)
      const newOrderWithIndex = newOrder.map((item, index) => ({
        ...item,
        order: index + 1,
      }));
      setDataSource(newOrderWithIndex);
      setAllGameTime(newOrderWithIndex);

      // ส่งไป API เฉพาะ id กับ order
      const payload = newOrderWithIndex.map((item) => ({
        id: item.id,
        order: item.order,
      }));

      await apiauth
        .put(`api/owner_game_time/UpdateOrderOwnerGameTime`, payload)
        .catch(() => {
          OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
        });
    }
  };
  const showDeleteConfirm = (id, data) => {
    Swal.fire({
      title: `${t("confirm_delete_this_set")}`,
      // text: `${t("no_number")} ${index}`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e5484d",
      cancelButtonColor: "#5b6b81",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        await apiauth
          .delete(`api/owner_game_time/deleteGameTime/${id}`)
          .then(async () => {
            GetOwnerGameTime();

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

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
          {t("trun_back")}
        </Button>
      </div>
      {isModalGame ? (
        <Modal_Game
          isModalGame={isModalGame}
          showModalGame={showModalGame}
          allGame={allGame}
          onSubmitGame={onSubmitGame}
          selectedProviderIds={selectedProviderIds}
        />
      ) : (
        <></>
      )}
      {isModalGameTime ? (
        <Modal_GameSchedule
          isModalGameTime={isModalGameTime}
          showModalGameTime={showModalGameTime}
          allGame={allGame}
          onSubmitGameTime={(payload) => onSubmitGameTime(payload)}
          selectedProviderIds={selectedProviderIds}
          providerSettingId={providerSettingId}
          initialData={oneGameTimeData}
        />
      ) : (
        <></>
      )}
      {loading ? (
        <Skeleton
          paragraph={{ rows: 20, width: [200, 500] }}
          loading={loading}
        ></Skeleton>
      ) : (
        <div>
          {" "}
          <div className="p-3 lg:p-4" style={cardBox}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              {/* Provider */}
              <div className="flex items-center justify-between lg:block min-w-[200px]">
                <div className="flex items-center gap-3">
                  <div
                    className="w-14 h-14 flex items-center justify-center overflow-hidden"
                    style={{
                      background: "var(--surface-sunk)",
                      border: "1px solid var(--line-soft)",
                      borderRadius: 8,
                    }}
                  >
                    <ProviderImage
                      src={onePriver?.game_provider ? `${URL_HOST}${onePriver.game_provider.img_provider}` : imageEmpty}
                      fallback={imageEmpty}
                      alt={onePriver?.game_provider?.provider_name}
                    />
                  </div>
                  <div>
                    <h2 style={{ ...sectionTitle, fontSize: 16 }}>
                      {(onePriver?.game_provider?.provider_name || "").toUpperCase()}
                    </h2>
                  </div>
                </div>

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
                          // /^\d*$/.test(e.target.value) &&
                          // setEnd_spin(e.target.value)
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
                        onChange={
                          (e) => {
                            const value = e.target.value;

                            if (/^\d*$/.test(value)) {
                              const num = Number(value);

                              if (value === "" || (num >= 0 && num <= 999999)) {
                                setStart_multiply(value);
                              }
                            }
                          }
                          // /^\d*$/.test(e.target.value) &&
                          // setStart_multiply(e.target.value)
                        }
                        className="num"
                        placeholder={t("min")}
                      />

                      {groupArrow}

                      <Input
                        type="text"
                        value={end_multiply}
                        maxLength={6}
                        onChange={
                          (e) => {
                            const value = e.target.value;

                            if (/^\d*$/.test(value)) {
                              const num = Number(value);

                              if (value === "" || (num >= 0 && num <= 999999)) {
                                setEnd_multiply(value);
                              }
                            }
                          }
                          // /^\d*$/.test(e.target.value) &&
                          // setEnd_multiply(e.target.value)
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
                    onClick={updateNumber}
                    disabled={readOnly()}
                  >
                    {t("edit")}
                  </Button>
                </div>
              </div>
              {/* end mobile collapse wrapper */}
            </div>
          </div>
          {!hasFeature("gameTime") ? (
            <Table
              rowKey="id"
              scroll={{
                x: 800,
              }}
              pagination={false}
              columns={columns_Basic}
              dataSource={allGame}
              loading={loading}
            />
          ) : (
            <div>
              <div className="p-3 lg:p-4" style={cardBox}>
                <PageToolbar
                  hint={
                    <>
                      {selectedProviderIds.length > 0 ? (
                        <span style={{ color: "var(--ink-900)" }}>
                          {t("select")}{" "}
                          <b className="num">
                            {selectedProviderIds.length} / {allGame.length}
                          </b>
                        </span>
                      ) : (
                        <span style={{ color: "var(--ink-900)" }}>
                          {t("total")} <b className="num">{allGame.length}</b>{" "}
                          {t("game")}
                        </span>
                      )}
                      <span style={{ marginLeft: 12 }}>
                        {t("choose_more_5_random")}
                      </span>
                    </>
                  }
                >
                  <Button icon={<AppstoreOutlined />} onClick={showModalGame}>
                    {t("choose_game_random_number")}
                  </Button>
                </PageToolbar>
                {selectedProviderIds.length > 0 ? (
                  <div className="flex overflow-x-auto gap-2 pb-1">
                    {selectedProviderIds.map((data) => (
                      <div className="min-w-32" style={thumbTile}>
                        <GameImage
                          src={`${URL_HOST}${data.game.img_game}`}
                          fallback={imageEmpty}
                          alt={data.game.game_name}
                        />
                        <p
                          className="text-center truncate"
                          style={{
                            fontSize: 12,
                            color: "var(--ink-500)",
                            margin: "4px 0 0",
                          }}
                        >
                          {data.game.game_name}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex overflow-x-auto gap-2 pb-1">
                    {allGame.map((data) => (
                      <div className="min-w-32" style={thumbTile}>
                        <GameImage
                          src={`${URL_HOST}${data.img_game}`}
                          fallback={imageEmpty}
                          alt={data.game_name}
                        />
                        <p
                          className="text-center truncate"
                          style={{
                            fontSize: 12,
                            color: "var(--ink-500)",
                            margin: "4px 0 0",
                          }}
                        >
                          {data.game_name}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <PageToolbar
                meter={{
                  label: t("schedule"),
                  used: allGameTime.length,
                  limit: limit,
                }}
                hint={t("choose_more_5_random_all")}
              >
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => showModalGameTime(null)}
                  disabled={allGameTime.length >= limit || readOnly()}
                >
                  {t("schedule")}
                </Button>
              </PageToolbar>
              {overTimes.length > 0 && (
                <OverPlanNote>{t("over_note_gameTime", { open: openTimes, limit })}</OverPlanNote>
              )}
              {allGameTime.length <= 0 ? (
                <div
                  className="lb-empty"
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    margin: 0,
                    maxWidth: "none",
                  }}
                >
                  {t("no_data")}
                </div>
              ) : (
                <DndContext
                  modifiers={[restrictToVerticalAxis]}
                  onDragEnd={onDragEnd}
                >
                  <SortableContext
                    items={dataSource.map((i) => i.order)}
                    strategy={verticalListSortingStrategy}
                  >
                    <Table
                      components={{
                        body: {
                          row: Row,
                        },
                      }}
                      rowKey="order"
                      scroll={{
                        x: 800,
                      }}
                      // pagination={{ pageSize: 36 }}
                      pagination={false}
                      columns={columns}
                      dataSource={dataSource}
                      loading={loading}
                    />
                  </SortableContext>
                </DndContext>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
