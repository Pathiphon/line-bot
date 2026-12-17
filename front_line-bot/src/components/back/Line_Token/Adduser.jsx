import React, { useCallback, useEffect, useState } from "react";
import { imgUrl } from "../../../ui/picture";
import { Button, Input, Modal } from "antd";
import apiauth from "../../../config/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import { ImageOptionSelect } from "../../../ui/PanelSelect";
import useSave, { saveProblem } from "../../../ui/useSave";

const NAME_MAX = 20;

// Adds a LINE channel, or changes one (`channel`).
export default function Adduser({ channel, onClose, onSaved }) {
  const { c } = useCopy();
  const [form, setForm] = useState({
    account_name: channel?.account_name || "",
    channel_secret: channel?.channel_secret || "",
    channel_access_token: channel?.channel_access_token || "",
    ownerId: channel?.ownerId || "",
  });
  const [owners, setOwners] = useState([]);
  const [ownersFailed, setOwnersFailed] = useState(false);
  const [error, setError] = useState("");
  const [saving, save] = useSave();
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const close = () => !saving && onClose();

  const loadOwners = useCallback(async () => {
    try {
      const { data } = await apiauth.get("api/owner/allOwnerAdminSelect");
      setOwners(data);
      setOwnersFailed(false);
    } catch {
      setOwnersFailed(true);
    }
  }, []);
  useEffect(() => {
    loadOwners();
  }, [loadOwners]);

  const submit = () => {
    if ((!channel && !form.account_name.trim()) || !form.channel_secret.trim() || !form.ownerId) return setError(c("ln_need"));
    setError("");
    return save(async () => {
      try {
        if (channel) await apiauth.put("api/line/updateOwnerLine", { ...form, id: channel.id });
        else await apiauth.post("api/line/addOwnerLine", form);
      } catch (err) {
        setError(err.response?.data?.code === "TOKEN_TAKEN" ? c("ln_taken") : saveProblem(c, err));
        return;
      }
      OpenNotification({ message: c(channel ? "saved" : "ln_added"), type: 1 });
      onClose();
      onSaved();
    });
  };

  return (
    <Modal
      open
      width={640}
      title={c(channel ? "ln_edit" : "ln_add")}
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
      <div style={{ paddingTop: 8 }}>
        {error && (
          <div className="lb-auth-error" role="alert">
            {error}
          </div>
        )}
        <label className="lb-field">
          <span>{c("ln_account")}</span>
          <Input
            value={form.account_name}
            maxLength={NAME_MAX}
            autoComplete="off"
            onChange={set("account_name")}
            suffix={
              <span className="num" style={{ color: "var(--ink-400)", fontSize: 12 }}>
                {form.account_name.length} / {NAME_MAX}
              </span>
            }
          />
        </label>
        <label className="lb-field">
          <span>Channel secret</span>
          <Input.TextArea rows={1} value={form.channel_secret} onChange={set("channel_secret")} />
        </label>
        <label className="lb-field">
          <span>Channel access token</span>
          <Input.TextArea rows={3} value={form.channel_access_token} onChange={set("channel_access_token")} />
        </label>
        <div className="lb-field" style={{ marginBottom: 0 }}>
          <span id="owner-select-label">{c("ln_owner")}</span>
          <ImageOptionSelect aria-labelledby="owner-select-label" placeholder={c("ln_owner")} value={form.ownerId} onChange={(ownerId) => setForm((f) => ({ ...f, ownerId }))} items={owners} src={(item) => imgUrl(item.img_icon)} alt={(item) => item.name} showName />
          {ownersFailed && (
            <small className="lb-field-err" role="alert">
              {c("ln_owner_fail")}{" "}
              <Button type="link" size="small" onClick={loadOwners}>
                {c("retry")}
              </Button>
            </small>
          )}
        </div>
      </div>
    </Modal>
  );
}
