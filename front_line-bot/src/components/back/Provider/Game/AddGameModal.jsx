import React, { useState, useEffect } from "react";
import { IMAGE_MAX_MB, tooBig } from "../../../../ui/upload";
import { fitImage, IMAGE_SPECS } from "../../../../ui/ImageFit";
import config from "../../../../config/configapi";
import { Button, Input, Modal, Skeleton, Switch } from "antd";
import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import OpenNotification from "../../../../Toast/OpenNotification";
import apiForm from "../../../../config/apiForm";

import API_URL from "../../../../config/api";
import { useTranslation } from "react-i18next";
import apiauth from "../../../../config/apiauth";

const dropzoneStyle = {
  position: "relative",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  width: "100%",
  height: 144,
  border: "1px dashed var(--line)",
  borderRadius: 8,
  background: "var(--surface)",
  color: "var(--ink-400)",
  fontSize: 13,
  cursor: "pointer",
};

function AddGameModal({
  isModalGame,
  showModal,
  get_AllGame,
  allGame,
  providerId,
  gameId,
}) {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [gamename, setGamename] = useState("");
  const [status, setStatus] = useState(true);
  const [hex_color, setHex_color] = useState("#dbdbdb");

  const [msgErr1, setMsgErr1] = useState("");

  const [img_game, setImagegame] = useState({});
  const [imagePreviewgame, setImagePreviewgame] = useState(null);
  const [imagegameBackup, setImagegameBackup] = useState({});
  const [checkimagegame, setCheckimagegame] = useState(false);

  useEffect(() => {
    clearForm();

    if (gameId != null) {
      const findone = allGame.find((obj) => {
        return obj.id === gameId;
      });
      setForm(findone);
    }
  }, [gameId]);

  const setForm = (findone) => {
    setGamename(findone.game_name);
    setStatus(findone.status === 0 ? true : false);
    setImagePreviewgame(
      findone.img_game !== null ? `${URL_HOST}${findone.img_game}` : null,
    );
    setImagegameBackup(findone.img_game);
    setHex_color(findone.hex_color);
  };
  const clearForm = () => {
    setGamename("");
    setStatus(true);
    setImagePreviewgame(null);
    setImagegameBackup({});
    setHex_color("#dbdbdb");
  };

  const CreateGame = async () => {
    if (gamename === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");

    const formData = new FormData();
    formData.append("img_game", img_game);
    formData.append("game_name", gamename);
    formData.append("status", status ? 0 : 1);
    formData.append("hex_color", hex_color);

    formData.append("providerId", providerId);

    await apiForm
      .post(`api/game/addGame`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModal();
        get_AllGame();
      })
      .catch((err) => {
        err.response.data.status === 400
          ? OpenNotification({
              message: `${t("there_already_this_name")}`,
              type: 3,
            })
          : OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const UpdateGame = async () => {
    if (gamename === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimagegame && typeof imagegameBackup === "string") {
        await apiauth.post(`api/game/deleteimagegame`, { id: gameId });
      }
    } catch (e) {}

    const formData = new FormData();
    formData.append("img_game", img_game);
    formData.append("id", gameId);
    formData.append("game_name", gamename);
    formData.append("checkimagegame", checkimagegame);
    formData.append("hex_color", hex_color);
    formData.append("status", status ? 0 : 1);

    await apiForm
      .put(`api/game/updateGame`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModal();
        get_AllGame();
        return res.data;
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const handleDelImageGame = (e) => {
    setImagegame({});
    setImagePreviewgame(null);
    setCheckimagegame(true);
  };

  const handleUploadImageGame = async (e) => {
    const input = e.target;
    if (!input.files[0]) return;
    if (tooBig(input.files[0])) {
      OpenNotification({
        message: `${t("image_too_big", { n: IMAGE_MAX_MB })}`,
        type: 3,
      });
      return;
    }
    // Opens the fit dialog only when the ratio differs from the recommended size.
    const file = await fitImage(input.files[0], IMAGE_SPECS.game);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagegame(file);
      setImagePreviewgame(reader.result);
      setCheckimagegame(true);
    };
    reader.readAsDataURL(file);
  };

  return (
    <Modal
      title={gameId === null ? `${t("add_games")}` : `${t("edit_game")}`}
      open={isModalGame}
      onOk={showModal}
      onCancel={showModal}
      width={700}
      key={0}
      footer={[
        <Button key="cancel" onClick={showModal}>
          {t("cancel")}
        </Button>,
        gameId === null ? (
          <Button key="create" type="primary" onClick={CreateGame}>
            {t("save")}
          </Button>
        ) : (
          <Button key="update" type="primary" onClick={UpdateGame}>
            {t("save")}
          </Button>
        ),
      ]}
    >
      <div style={{ paddingTop: 8 }}>
        {msgErr1 ? (
          <div className="lb-auth-error" role="alert">
            {msgErr1}
          </div>
        ) : (
          <></>
        )}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2" style={{ gap: 20 }}>
          <div className="w-full">
            <div
              className="flex items-center justify-between"
              style={{ gap: 8, marginBottom: 8 }}
            >
              <span
                style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" }}
              >
                {t("upload_picture_game")}
              </span>
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                aria-label="ลบรูป"
                title="ลบรูป"
                onClick={handleDelImageGame}
              />
            </div>
            {/* Card preview: background is the game's card colour. */}
            <div
              className="w-full"
              style={{
                backgroundColor: hex_color,
                border: "1px solid var(--line)",
                borderRadius: 10,
              }}
            >
              <div className="m-4">
                <div className="flex items-center justify-center w-full">
                  {imagePreviewgame ? (
                    <img
                      className="rounded-sm h-36"
                      src={imagePreviewgame && imagePreviewgame}
                      alt="nice2"
                    />
                  ) : (
                    <label style={dropzoneStyle}>
                      <UploadOutlined style={{ fontSize: 20 }} aria-hidden="true" />
                      <span>{t("select_image_file")}</span>
                      <input
                        type="file"
                        accept="image/png, image/jpeg,image/webp"
                        className="lb-visually-hidden"
                        name="imagedriving"
                        onChange={handleUploadImageGame}
                      />
                    </label>
                  )}
                </div>
                <Skeleton className="mt-1"/>
              </div>
            </div>
          </div>
          <div className="w-full">
            <label className="lb-field">
              <span>{t("game_name")}</span>
              <Input
                value={gamename}
                onChange={(e) => setGamename(e.target.value)}
                aria-describedby="outlined-weight-helper-text"
                autoComplete="off"
              />
            </label>
            <div className="lb-field">
              <span>{t("status")}</span>
              <Switch
                checked={status}
                onChange={(e) => {
                  setStatus(!status);
                }}
              />
            </div>
            <label className="lb-field">
              <span>สีการ์ด</span>
              <span className="flex items-center" style={{ gap: 8 }}>
                <input
                  type="color"
                  onChange={(e) => setHex_color(e.target.value)}
                  name="favcolor"
                  value={hex_color}
                  style={{
                    width: 40,
                    height: 32,
                    padding: 2,
                    border: "1px solid var(--line)",
                    borderRadius: 6,
                    background: "var(--surface)",
                    cursor: "pointer",
                  }}
                />
                <span className="num" style={{ fontSize: 13, color: "var(--ink-500)" }}>
                  {hex_color}
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default AddGameModal;
