import React, { useMemo, useState, useEffect } from "react";
import { Modal, TimePicker, InputNumber, Switch, Input, Button } from "antd";
import Table from "../../../ui/SkTable";
import { SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import imageEmpty from "../../../image/emptyimg.png";
import config from "../../../config/configapi";
import { LazyLoadImage } from "react-lazy-load-image-component";
import ErrorMessage from "../../../Toast/ErrorMessage";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import { useCookies } from "react-cookie";

export default function Modal_GameSchedule({
  isModalGameTime,
  showModalGameTime,
  allGame,
  onSubmitGameTime,
  initialData,
  loading = false,
  providerSettingId,
}) {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [msgErr1, setMsgErr1] = useState("");
  const [cookies] = useCookies([TOKEN_KEY_OWNER]);
  const ownerCK = cookies[TOKEN_KEY_OWNER];
  // --- state ระดับ modal ---
  const [startTime, setStartTime] = useState(
    initialData?.start_time ? dayjs(initialData.start_time, "HH:mm") : null,
  );
  const [endTime, setEndTime] = useState(
    initialData?.end_time ? dayjs(initialData.end_time, "HH:mm") : null,
  );
  const [gameTimeId, setGameTimeId] = useState(
    initialData?.id ? initialData.id : null,
  );
  const [name, setName] = useState(initialData?.name ? initialData.name : "",);
  const [status, setStatus] = useState(
    initialData?.status === 0 ? true : false,
  );

  const [searchText, setSearchText] = useState("");

  const [selectedGames, setSelectedGames] = useState(() => {
    if (initialData?.owner_game_schedules?.length) {
      return initialData.owner_game_schedules.map((s) => ({
        gameId: s.gameId,
        order: s.order,
        winrate: s.winrate ?? 1,
        spin: s.spin ?? 1,
        multiply: s.multiply ?? 1000,
      }));
    }
    return [];
  });

  const selectedRowKeys = selectedGames.map((g) => g.gameId);

  // --- dataSource ---
  const dataSource = useMemo(() => {
    return (allGame || []).map((item) => ({
      key: item.id,
      gameId: item.id,
      game_name: item.game_name,
      img_game: item.img_game,
      hex_color: item.hex_color,
      order: item.order,
      status: item.status,
    }));
  }, [allGame]);

  // --- filteredDataSource ---
  const filteredDataSource = useMemo(() => {
    if (!searchText.trim()) return dataSource;
    return dataSource.filter((item) =>
      item.game_name?.toLowerCase().includes(searchText.toLowerCase()),
    );
  }, [dataSource, searchText]);

  // --- handle startTime change ---
  const handleStartTimeChange = (val) => {
    setStartTime(val);
    if (val && endTime) {
      const startMinutes = val.hour() * 60 + val.minute();
      const endMinutes = endTime.hour() * 60 + endTime.minute();
      if (endMinutes <= startMinutes) {
        setEndTime(null);
      }
    }
    setMsgErr1("");
  };

  // --- handle endTime change ---
  const handleEndTimeChange = (val) => {
    if (val && startTime) {
      const startMinutes = startTime.hour() * 60 + startTime.minute();
      const endMinutes = val.hour() * 60 + val.minute();
      if (endMinutes <= startMinutes) {
        setMsgErr1(`${t("endtime_longer_starttime")}`);
        return;
      }
    }
    setEndTime(val);
    setMsgErr1("");
  };

  // --- disabledTime สำหรับ endTime picker ---
  const disabledEndTime = () => {
    if (!startTime) return {};
    const startHour = startTime.hour();
    const startMinute = startTime.minute();
    return {
      disabledHours: () => Array.from({ length: startHour }, (_, i) => i),
      disabledMinutes: (selectedHour) => {
        if (selectedHour === startHour) {
          return Array.from({ length: startMinute + 1 }, (_, i) => i);
        }
        return [];
      },
    };
  };

  // --- select / deselect row ---
  const handleSelect = (record, selected) => {
    setSelectedGames((prev) => {
      const exists = prev.find((g) => g.gameId === record.gameId);

      if (!selected && exists) {
        return prev
          .filter((g) => g.gameId !== record.gameId)
          .map((item, idx) => ({ ...item, order: idx + 1 }));
      }

      if (selected && !exists) {
        return [
          ...prev,
          {
            gameId: record.gameId,
            order: prev.length + 1,
            winrate: 1,
            spin: 1,
            multiply: 1000,
          },
        ];
      }

      return prev;
    });
  };

  // --- update field ของเกมที่ select ---
  const handleFieldChange = (gameId, field, value) => {
    setSelectedGames((prev) =>
      prev.map((g) => (g.gameId === gameId ? { ...g, [field]: value } : g)),
    );
  };

  // --- columns ---
  const columns = [
    {
      title: `${t("no_number")}`,
      key: "order",
      width: 80,
      align: "center",
      render: (_, record) => {
        const found = selectedGames.find((g) => g.gameId === record.gameId);
        return found ? (
          <span
            className="lb-kbd num"
            style={{ minWidth: 28, display: "inline-block", textAlign: "center" }}
          >
            {found.order}
          </span>
        ) : (
          <span className="lb-muted">-</span>
        );
      },
    },
    {
      title: `${t("image")}`,
      dataIndex: "img_game",
      key: "img_game",
      width: 90,
      render: (img_game) => {
        const imageSrc = img_game ? `${URL_HOST}${img_game}` : imageEmpty;
        return img_game ? (
          <LazyLoadImage
            className="h-12 object-contain rounded-md -my-2"
            alt=""
            src={imageSrc}
            onError={({ currentTarget }) => {
              currentTarget.onerror = null;
              currentTarget.src = imageEmpty;
            }}
          />
        ) : (
          <span className="lb-muted">-</span>
        );
      },
    },
    {
      title: `${t("game_name")}`,
      dataIndex: "game_name",
      key: "game_name",
      render: (game_name) => (
        <span
          style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)" }}
        >
          {game_name}
        </span>
      ),
    },
    {
      title: `${t("winrate_txt")}`,
      key: "winrate",
      width: 130,
      render: (_, record) => {
        const found = selectedGames.find((g) => g.gameId === record.gameId);
        if (!found) return <span className="lb-muted">-</span>;
        return (
          <InputNumber
            min={1}
            max={100}
            value={found.winrate}
            onChange={(val) =>
              handleFieldChange(record.gameId, "winrate", val ?? 1)
            }
            className="w-full num"
            suffix="%"
          />
        );
      },
    },
    {
      title: `${t("spin_txt")}`,
      key: "spin",
      width: 110,
      render: (_, record) => {
        const found = selectedGames.find((g) => g.gameId === record.gameId);
        if (!found) return <span className="lb-muted">-</span>;
        return (
          <InputNumber
            min={1}
            max={100}
            value={found.spin}
            onChange={(val) =>
              handleFieldChange(record.gameId, "spin", val ?? 1)
            }
            className="w-full num"
            suffix="%"
          />
        );
      },
    },
    {
      title: `${t("multiply_txt")}`,
      key: "multiply",
      width: 120,
      render: (_, record) => {
        const found = selectedGames.find((g) => g.gameId === record.gameId);
        if (!found) return <span className="lb-muted">-</span>;
        return (
          <InputNumber
            min={100}
            max={999999}
            value={found.multiply}
            onChange={(val) =>
              handleFieldChange(record.gameId, "multiply", val ?? 1000)
            }
            className="w-full num"
            prefix="x"
          />
        );
      },
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onSelect: handleSelect,

    onSelectAll: (selected, selectedRows) => {
      if (selected) {
        const allSelected = selectedRows.map((item, index) => ({
          gameId: item.gameId,
          order: index + 1,
          winrate: 1,
          spin: 1,
          multiply: 1000,
        }));
        setSelectedGames(allSelected);
      } else {
        setSelectedGames([]);
      }
    },
  };

  // --- build payload & submit ---
  const handleSubmit = () => {
    const payload = {
      ...(initialData?.id ? { id: initialData.id } : {}),
      start_time: startTime ? startTime.format("HH:mm") : null,
      end_time: endTime ? endTime.format("HH:mm") : null,
      id: gameTimeId ? gameTimeId : null,
      status: status ? 0 : 1,
      name:name,
      order: initialData?.order ?? 1,
      providerSettingId:
        providerSettingId ?? initialData?.providerSettingId ?? null,
      ownerId: ownerCK.id,
      owner_game_schedules: selectedGames.map((g) => {
        const gameObj = allGame.find((ag) => ag.id === g.gameId) ?? null;
        const existingSchedule = initialData?.owner_game_schedules?.find(
          (s) => s.gameId === g.gameId,
        );

        return {
          ...(existingSchedule?.id ? { id: existingSchedule.id } : {}),
          winrate: g.winrate,
          spin: g.spin,
          multiply: g.multiply,
          order: g.order,
          ...(existingSchedule?.gameTimeId
            ? { gameTimeId: existingSchedule.gameTimeId }
            : {}),
          gameId: g.gameId,
          game: gameObj
            ? {
                id: gameObj.id,
                game_name: gameObj.game_name,
                img_game: gameObj.img_game,
                hex_color: gameObj.hex_color,
                order: gameObj.order,
                status: gameObj.status,
                createdAt: gameObj.createdAt,
                updatedAt: gameObj.updatedAt,
                providerId: gameObj.providerId,
              }
            : null,
        };
      }),
    };

    // ✅ validation
    if (
      !payload.start_time ||
      !payload.end_time ||
      payload.owner_game_schedules.length <= 0
    ) {
      setMsgErr1(`${t("select_time_choose_one_game")}`);
      return;
    }
    if(payload.name.length<=0){
       setMsgErr1(`${t("enter_set_name")}`);
      return;
    }

    if (startTime && endTime) {
      const startMinutes = startTime.hour() * 60 + startTime.minute();
      const endMinutes = endTime.hour() * 60 + endTime.minute();
      if (endMinutes <= startMinutes) {
        setMsgErr1(`${t("endtime_longer_starttime")}`);
        return;
      }
    }

    onSubmitGameTime(payload);
  };

  return (
    <Modal
      style={{ top: 10 }}
      title={t("schedule")}
      open={isModalGameTime}
      onCancel={() => showModalGameTime(null, null)}
      width={1050}
      height={"90vh"}
      destroyshowModalGameTime
      footer={[
        <Button key="cancel" onClick={() => showModalGameTime(null, null)}>
          {t("cancel")}
        </Button>,
        <Button
          key="save"
          type="primary"
          onClick={handleSubmit}
          disabled={loading}
        >
          {gameTimeId === null ? t("save") : t("edit")}
        </Button>,
      ]}
    >
      {/* ── Time Range ── */}
      <div
        className="flex flex-wrap gap-4"
        style={{
          margin: "8px 0 16px",
          padding: 16,
          background: "var(--surface-sunk)",
          border: "1px solid var(--line-soft)",
          borderRadius: 8,
        }}
      >
        <div className="flex flex-col gap-1">
          <label style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" }}>
            {t("notify_message")}{" "}
            <span className="num" style={{ color: "var(--ink-400)" }}>
              ({name.length}/30)
            </span>
          </label>
          <Input
            value={name}
            onChange={(e)=>setName(e.target.value)}
            maxLength={30}
            placeholder={`${t("notify_message")}`}
            className="w-64 lg:w-64"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" }}>
            {t("start_time")}
          </label>
          <TimePicker
            value={startTime}
            onChange={handleStartTimeChange}
            format="HH:mm"
            placeholder={`${t("select")} ${t("start_time")}`}
            className="w-44 num"
            // ✅ เซ็ตค่าทันทีโดยไม่ต้องกด ตกลง
            changeOnScroll
            needConfirm={false}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" }}>
            {t("end_time")}
          </label>
          <TimePicker
            value={endTime}
            onChange={handleEndTimeChange}
            format="HH:mm"
            placeholder={`${t("select")} ${t("end_time")}`}
            className="w-44 num"
            disabledTime={disabledEndTime}
            hideDisabledOptions
            // ✅ เซ็ตค่าทันทีโดยไม่ต้องกด ตกลง
            changeOnScroll
            needConfirm={false}
          />
        </div>
        <div className="flex flex-col gap-1">
          <p style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" , margin: 0 }}>{t("status")}</p>
          <span style={{ display: "flex", alignItems: "center", minHeight: 40 }}>
          <Switch
            checkedChildren={t("enable")}
            unCheckedChildren={t("disable")}
            checked={status}
            onChange={(e) => {
              setStatus(!status);
            }}
          />
          </span>
        </div>
      </div>

      {/* ── Search ── */}
      <Input
        placeholder={t("search_game_name")}
        prefix={
          <SearchOutlined
            aria-hidden="true"
            style={{ color: "var(--ink-400)" }}
          />
        }
        allowClear
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      {/* ── Game Table ── */}
      <Table
        className="custom-table-checkbox"
        rowSelection={rowSelection}
        columns={columns}
        dataSource={filteredDataSource}
        loading={loading}
        pagination={false}
        scroll={{ x: 820, y: 420 }}
        size="small"
      />
        {msgErr1 ? <ErrorMessage message={msgErr1} /> : <></>}
    </Modal>
  );
}
