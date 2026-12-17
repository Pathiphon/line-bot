import React, { useState } from "react";
import { imgUrl } from "../../../ui/picture";
import { Button, Input, Modal } from "antd";
import OpenNotification from "../../../Toast/OpenNotification";
import apiForm from "../../../config/apiForm";
import { useCopy } from "../../../ui/copy";
import { IMAGE_SPECS } from "../../../ui/ImageFit";
import ImagePick, { pictureOf } from "../../../ui/ImagePick";
import useSave, { saveProblem } from "../../../ui/useSave";

// Adds a game provider, or changes one (`provider`).
export default function AddCampModal({ provider, onClose, onSaved }) {
  const { c } = useCopy();
  const [name, setName] = useState(provider?.provider_name || "");
  const [picture, setPicture] = useState(() => pictureOf(provider?.img_provider && imgUrl(provider.img_provider)));
  const [error, setError] = useState("");
  const [saving, save] = useSave();
  const close = () => !saving && onClose();

  const submit = () => {
    if (!name.trim()) return setError(c("ad_prov_need"));
    setError("");
    const form = new FormData();
    if (picture.file) form.append("img_provider", picture.file);
    form.append("provider_name", name);
    if (provider) {
      form.append("id", provider.id);
      form.append("checkimageProvider", picture.changed);
    }
    return save(async () => {
      try {
        if (provider) await apiForm.put("api/game_provider/updateProvider", form);
        else await apiForm.post("api/game_provider/addProvider", form);
      } catch (err) {
        setError(err.response?.data?.code === "NAME_TAKEN" ? c("ad_prov_taken") : saveProblem(c, err));
        return;
      }
      OpenNotification({ message: c(provider ? "saved" : "ad_prov_added"), type: 1 });
      onClose();
      onSaved();
    });
  };

  return (
    <Modal
      open
      width={560}
      title={c(provider ? "ad_prov_edit" : "ad_prov_add")}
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
      <div className="lb-cat-form is-square">
        <ImagePick label={c("ad_prov_icon")} alt={name} spec={IMAGE_SPECS.provider} value={picture} onChange={setPicture} disabled={saving} />
        <label className="lb-field">
          <span>{c("ad_prov_name")}</span>
          <Input value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} onPressEnter={submit} />
        </label>
      </div>
    </Modal>
  );
}
