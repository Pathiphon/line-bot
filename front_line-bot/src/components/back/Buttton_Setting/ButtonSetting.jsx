import React, { useCallback, useEffect, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { Button } from "antd";
import { DeleteOutlined, SaveOutlined, UploadOutlined } from "@ant-design/icons";
import OpenNotification from "../../../Toast/OpenNotification";
import apiForm from "../../../config/apiForm";
import apiauth from "../../../config/apiauth";
import { confirmDelete } from "../../../ui/confirm";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import Table from "../../../ui/SkTable";
import { IMAGE_MAX_MB, tooBig } from "../../../ui/upload";
import useSave, { saveProblem } from "../../../ui/useSave";

const dropzoneStyle = {
  position: "relative",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 4,
  width: "100%",
  height: 80,
  border: "1px dashed var(--line)",
  borderRadius: 8,
  background: "var(--surface)",
  color: "var(--ink-400)",
  fontSize: 13,
  cursor: "pointer",
};

// /admin/buttonsetting: the pictures a customer's Flex buttons can use.
export default function ButtonSetting() {
  const { c } = useCopy();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [picture, setPicture] = useState(null); // { file, url } once one is chosen
  const [error, setError] = useState("");
  const [saving, save] = useSave();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiauth.get("api/button/AllButton");
      setList(data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const pick = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (tooBig(file)) {
      OpenNotification({ message: c("sv_image_big", { n: IMAGE_MAX_MB }), type: 3 });
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setPicture({ file, url: reader.result });
    reader.readAsDataURL(file);
  };
  const clear = () => {
    setPicture(null);
    setError("");
  };
  const submit = () =>
    save(async () => {
      setError("");
      const form = new FormData();
      form.append("img_button", picture.file);
      try {
        await apiForm.post("api/button/addButton", form);
      } catch (err) {
        setError(saveProblem(c, err));
        return;
      }
      OpenNotification({ message: c("bt_added"), type: 1 });
      setPicture(null);
      await load();
    });

  const remove = async (id) => {
    if (!(await confirmDelete(c, { title: c("bt_del_t"), text: c("ad_del_gone") }))) return;
    try {
      await apiauth.delete(`api/button/deleteButton/${id}`);
      OpenNotification({ message: c("ad_did_del"), type: 1 });
      load();
    } catch {
      OpenNotification({ message: c("ad_del_fail"), type: 4 });
    }
  };

  const placeOf = (row) => list.indexOf(row) + 1;
  const columns = [
    {
      title: c("bt_col"),
      dataIndex: "img_button",
      render: (img, row) => (
        <img src={imgUrl(img)} onError={onImgError} alt={c("bt_alt", { n: placeOf(row) })} loading="lazy" style={{ height: 48, maxWidth: "100%", objectFit: "contain", borderRadius: 6 }} />
      ),
    },
    {
      title: c("bt_manage"),
      key: "actions",
      align: "right",
      width: 96,
      render: (_, row) => (
        <div className="lb-row-actions">
          <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={c("bt_del", { n: placeOf(row) })} onClick={() => remove(row.id)} />
        </div>
      ),
    },
  ];

  return (
    <div>
      <section aria-label={c("bt_add")} style={{ padding: 16, marginBottom: 16, border: "1px solid var(--line)", borderRadius: 10, background: "var(--surface-sunk)" }}>
        <div className="flex items-center justify-between" style={{ gap: 8, marginBottom: 8, minHeight: 32 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>{c("bt_add")}</span>
          {picture && <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={c("bt_clear")} title={c("bt_clear")} disabled={saving} onClick={clear} />}
        </div>
        {error && (
          <div className="lb-auth-error" role="alert">
            {error}
          </div>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center" style={{ gap: 16 }}>
          <div className="flex items-center justify-center" style={{ flex: "1 1 auto", minWidth: 0 }}>
            {picture ? (
              <img className="rounded-sm h-20" style={{ maxWidth: "100%", objectFit: "contain" }} src={picture.url} alt={c("bt_preview")} />
            ) : (
              <label style={dropzoneStyle} className="lb-field-box">
                <UploadOutlined style={{ fontSize: 20 }} aria-hidden="true" />
                <span>{c("ad_image_pick")}</span>
                <input type="file" accept="image/png, image/jpeg, image/webp" className="lb-visually-hidden" onChange={pick} />
              </label>
            )}
          </div>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} disabled={!picture} onClick={submit}>
            {c("save")}
          </Button>
        </div>
      </section>
      {failed ? (
        <LoadFail title={c("bt_load_fail")} note={c("ad_load_note")} onRetry={load} />
      ) : (
        <Table size="middle" pagination={list.length > 15 ? { pageSize: 15 } : false} rowKey="id" columns={columns} dataSource={list} loading={loading} locale={{ emptyText: <div className="lb-empty">{c("bt_none")}</div> }} />
      )}
    </div>
  );
}
