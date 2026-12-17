import React, { useState } from "react";
import { imgUrl } from "../../../../ui/picture";
import { Button, Input, Modal, Switch } from "antd";
import OpenNotification from "../../../../Toast/OpenNotification";
import apiForm from "../../../../config/apiForm";
import { useCopy } from "../../../../ui/copy";
import { IMAGE_SPECS } from "../../../../ui/ImageFit";
import ImagePick, { pictureOf } from "../../../../ui/ImagePick";
import useSave, { saveProblem } from "../../../../ui/useSave";

// Adds a game to a provider, or changes one (`game`).
export default function AddGameModal({ game, providerId, onClose, onSaved }) {
  const { c } = useCopy();
  const [name, setName] = useState(game?.game_name || "");
  const [on, setOn] = useState(game ? game.status === 0 : true);
  const [color, setColor] = useState(game?.hex_color || "#dbdbdb");
  const [picture, setPicture] = useState(() => pictureOf(game?.img_game && imgUrl(game.img_game)));
  const [error, setError] = useState("");
  const [saving, save] = useSave();
  const close = () => !saving && onClose();

  const submit = () => {
    if (!name.trim()) return setError(c("ad_game_need"));
    setError("");
    const form = new FormData();
    if (picture.file) form.append("img_game", picture.file);
    form.append("game_name", name);
    form.append("status", on ? 0 : 1);
    form.append("hex_color", color);
    if (game) {
      form.append("id", game.id);
      form.append("checkimagegame", picture.changed);
    } else form.append("providerId", providerId);
    return save(async () => {
      try {
        if (game) await apiForm.put("api/game/updateGame", form);
        else await apiForm.post("api/game/addGame", form);
      } catch (err) {
        setError(err.response?.data?.code === "NAME_TAKEN" ? c("ad_game_taken") : saveProblem(c, err));
        return;
      }
      OpenNotification({ message: c(game ? "saved" : "ad_game_added"), type: 1 });
      onClose();
      onSaved();
    });
  };

  return (
    <Modal
      open
      width={640}
      title={c(game ? "ad_game_edit" : "ad_game_add")}
      onCancel={close}
      footer={[
        <Button key="cancel" disabled={saving} onClick={close}>
          {c("cancel")}
        </Button>,
        <Button key="save" type="primary" loading={saving} onClick={submit}>
          {c("save")}
        </Button>,
      ]}
    >
      {error && (
        <div className="lb-auth-error" role="alert">
          {error}
        </div>
      )}
      <div className="lb-cat-form">
        <ImagePick label={c("ad_game_image")} alt={name} spec={IMAGE_SPECS.game} value={picture} onChange={setPicture} disabled={saving} />
        <div>
          <label className="lb-field">
            <span>{c("ad_game_name")}</span>
            <Input value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} onPressEnter={submit} />
          </label>
          <div className="lb-field">
            <span>{c("ad_status")}</span>
            <div className="lb-cat-inline">
              <Switch checked={on} onChange={setOn} aria-label={c("ad_game_on")} />
              {c(on ? "ad_on" : "ad_off")}
            </div>
          </div>
          <label className="lb-field">
            <span>{c("ad_game_color")}</span>
            <span className="lb-cat-inline">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              <span className="num">{color}</span>
            </span>
          </label>
        </div>
      </div>
    </Modal>
  );
}
