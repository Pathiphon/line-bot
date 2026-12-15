import React, { useMemo, useState, useEffect } from "react";
import { Modal, Image, Input, Button } from "antd";
import Table from "../../../ui/SkTable";
import { SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import imageEmpty from "../../../image/emptyimg.png";
import config from "../../../config/configapi";
import { LazyLoadImage } from "react-lazy-load-image-component";

export default function Modal_Game({
  isModalGame,
  showModalGame,
  allGame,
  onSubmitGame,
  selectedProviderIds,
  loading = false,
  getId,
}) {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [selectedProviders, setSelectedProviders] =
    useState(selectedProviderIds);
  const [searchText, setSearchText] = useState("");
  const selectedRowKeys = selectedProviders.map((p) => p.gameId);

  const dataSource = useMemo(() => {
    return (allGame || []).map((item) => ({
      key: item.id,
      gameId: item.id,
      game_name: item.game_name,
      img_game: item.img_game,
      order: item.order,
      status: item.status,
    }));
  }, [allGame]);

  const filteredDataSource = useMemo(() => {
    if (!searchText.trim()) return dataSource;
    return dataSource.filter((item) =>
      item.game_name?.toLowerCase().includes(searchText.toLowerCase())
    );
  }, [dataSource, searchText]);

  const handleSelect = (record, selected) => {
    setSelectedProviders((prev) => {
      const exists = prev.find((p) => p.gameId === record.gameId);

      // ❌ uncheck
      if (!selected && exists) {
        const filtered = prev.filter((p) => p.gameId !== record.gameId);

        return filtered.map((item, index) => ({
          ...item,
          order: index + 1,
        }));
      }

      // ✅ check ใหม่
      if (selected && !exists) {
        return [
          ...prev,
          {
            gameId: record.gameId,
            order: prev.length + 1,
          },
        ];
      }

      return prev;
    });
  };

  const columns = [
    {
      title: `${t("no_number")}`,
      key: "order",
      width: 80,
      render: (_, record) => {
        const found = selectedProviders.find((p) => p.gameId === record.gameId);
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

  const rowSelection = {
    selectedRowKeys,
    onSelect: handleSelect,

    onSelectAll: (selected, selectedRows) => {
      // ✅ เลือกทั้งหมด
      if (selected) {
        const allSelected = selectedRows.map((item, index) => ({
          gameId: item.gameId,
          order: index + 1,
        }));

        setSelectedProviders(allSelected);
      }

      // ❌ ยกเลิกเลือกทั้งหมด
      else {
        setSelectedProviders([]);
      }
    },
  };

  const handleSubmit = () => {
    // ส่งกลับเป็น array ของ id เช่น [1,2,3]
    onSubmitGame(selectedProviders);
  };

  return (
    <Modal
      style={{ top: 10 }}
      title={t("choose_game_random_number")}
      open={isModalGame}
      onCancel={showModalGame}
      width={1000}
      destroyOnClose
      footer={[
        <Button key="cancel" onClick={showModalGame}>
          {t("cancel")}
        </Button>,
        <Button
          key="save"
          type="primary"
          onClick={handleSubmit}
          disabled={loading}
        >
          {t("save")}
        </Button>,
      ]}
    >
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
        style={{ margin: "8px 0 16px" }}
      />
      <Table
        rowSelection={rowSelection}
        className="custom-table-checkbox"
        columns={columns}
        dataSource={filteredDataSource}
        loading={loading}
        pagination={false}
        scroll={{ x: 820, y: "60vh" }}
      />
      <br />
    </Modal>
  );
}