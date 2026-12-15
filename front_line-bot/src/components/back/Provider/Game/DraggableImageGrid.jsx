import React, { useState, useEffect, useCallback } from "react";
import {
  GridContextProvider,
  GridDropZone,
  GridItem,
  swap,
} from "react-grid-dnd";
import { Button, Tooltip } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import imageEmpty from "../../../../image/emptyimg.png";
import config from "../../../../config/configapi";
import AddGameModal from "./AddGameModal";
import { LazyLoadImage } from "react-lazy-load-image-component";
import Swal from "sweetalert2";
import API_URL from "../../../../config/api";
import OpenNotification from "../../../../Toast/OpenNotification";

import { useTranslation } from "react-i18next";
import apiauth from "../../../../config/apiauth";

const DraggableImageGrid = ({
  allGame,
  onOrderChange,
  isModalGame,
  showModal,
  get_AllGame,
  gameId,
  providerId,
  setGameId,
  setIsModalGame,
}) => {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [items, setItems] = useState(allGame);
  const [boxesPerRow, setBoxesPerRow] = useState(5);
  const [heightPerRow, setHeightPerRow] = useState(250);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    setBoxesPerRow(windowWidth < 768 ? 3 : 6);
    setHeightPerRow(windowWidth < 768 ? 200 : 250);
  }, [windowWidth]);

  useEffect(() => {
    setItems(allGame);
  }, [allGame]);

  const onChange = useCallback(
    (sourceId, sourceIndex, targetIndex) => {
      const nextState = swap(items, sourceIndex, targetIndex);
      const updatedItems = nextState.map((item, index) => ({
        ...item,
        order: index + 1,
      }));
      setItems(updatedItems);

      onOrderChange(updatedItems);
    },
    [items, onOrderChange],
  );

  const showModalGameEdit = (id) => {
    setGameId(id);
    setIsModalGame(!isModalGame);
  };
  const showDeleteConfirm = async (id, game) => {
    await Swal.fire({
      title: `${t("confirm_delete_this_game")}`,
      text: game.game_name,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        await apiauth
          .delete(`api/game/deleteGame/${id}`)
          .then(async () => {
            // The server removes the game's picture with the game.
            get_AllGame();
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
      {isModalGame ? (
        <AddGameModal
          isModalGame={isModalGame}
          showModal={showModal}
          get_AllGame={get_AllGame}
          allGame={allGame}
          gameId={gameId}
          providerId={providerId}
        />
      ) : (
        <></>
      )}

      <GridContextProvider onChange={onChange}>
        <GridDropZone
          id="items"
          boxesPerRow={boxesPerRow}
          rowHeight={heightPerRow}
          style={{
            height: `${Math.ceil(items.length / boxesPerRow) * heightPerRow}px`,
          }}
        >
          {items.map((game) => (
            <GridItem key={game.id} className="py-1">
              <div
                className="p-1 m-0.5 lg:p-2 lg:m-1 cursor-move relative h-full flex flex-col"
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                }}
              >
                <div
                  className="flex-grow flex items-center justify-center overflow-hidden"
                  style={{ height: "150px" }}
                >
                  {game.img_game.startsWith("https://") ? (
                    <LazyLoadImage
                      className="w-full h-full object-contain rounded-t-md pointer-events-none "
                      src={game.img_game}
                      // onError={({ currentTarget }) => {
                      //   currentTarget.onerror = null;
                      //   currentTarget.src = imageEmpty;
                      // }}
                      draggable="false"
                      alt={game.game_name}
                    />
                  ) : (
                    <LazyLoadImage
                      className="w-full h-full object-contain rounded-t-md pointer-events-none "
                      src={
                        `${URL_HOST}${game.img_game}` !== null
                          ? `${URL_HOST}${game.img_game}`
                          : game.img_game !== null
                            ? `${URL_HOST}${game.img_game}`
                            : imageEmpty
                      }
                      onError={({ currentTarget }) => {
                        currentTarget.onerror = null;
                        currentTarget.src = imageEmpty;
                      }}
                      draggable="false"
                      alt={game.game_name}
                    />
                  )}
                  {/* <LazyLoadImage
                    className="w-full h-full object-contain rounded-t-md pointer-events-none "
                    src={
                      `${URL_HOST}${game.img_game}` !== null
                        ? `${URL_HOST}${game.img_game}`
                        : game.img_game !== null
                          ? `${URL_HOST}${game.img_game}`
                          : imageEmpty
                    }
                    onError={({ currentTarget }) => {
                      currentTarget.onerror = null;
                      currentTarget.src = imageEmpty;
                    }}
                    draggable="false"
                    alt={game.game_name}
                  /> */}
                </div>
                <div
                  className="h-6 text-center w-full mx-auto flex justify-center align-middle"
                  style={{ backgroundColor: game.hex_color, borderRadius: 6 }}
                  title="สีการ์ด"
                >
                  <span
                    className="num my-auto"
                    style={{ fontSize: 12, color: "var(--ink-900)" }}
                  >
                    {game.hex_color}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between" style={{ gap: 4 }}>
                  <Tooltip title={game.game_name} className="w-full text-left">
                    <span
                      className="text-ellipsis overflow-hidden line-clamp-1 text-left text-sm"
                      style={{ color: "var(--ink-900)", fontWeight: 500 }}
                    >
                      {game.game_name}
                    </span>
                  </Tooltip>
                  <div className="flex justify-end items-center" style={{ flex: "none" }}>
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      aria-label={`${t("edit")} ${game.game_name}`}
                      onClick={() => showModalGameEdit(game.id)}
                    />
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={`ลบ ${game.game_name}`}
                      onClick={() => showDeleteConfirm(game.id, game)}
                    />
                  </div>
                </div>
              </div>
            </GridItem>
          ))}
        </GridDropZone>
      </GridContextProvider>
    </div>
  );
};

export default DraggableImageGrid;
