import React, { useState, useEffect } from "react";
import { IMAGE_MAX_MB, tooBig } from "../../../ui/upload";
import { fitImage, IMAGE_SPECS } from "../../../ui/ImageFit";
import { Modal, Switch, Button, Input } from "antd";
import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import { readOnly } from "../../../ui/PageToolbar";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";
import ErrorMessage from "../../../Toast/ErrorMessage";
import apiauth from "../../../config/owner/apiauth";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import config from "../../../config/configapi";
import apiForm from "../../../config/owner/apiForm";
import Swal from "sweetalert2";

// The reply text is sent by the card's button, and LINE takes at most 300 characters there.
// A longer one makes LINE refuse the whole promotion carousel.
const REPLY_MAX = 300;

function AddPromotion({
  isModalPromotion,
  showModalPromotion,
  getId,
  get_AllPromotion,
  allPromotion,
}) {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [msgErr1, setMsgErr1] = useState("");
  const [status, setStatus] = useState(true);
  const [content_txt, setContent_txt] = useState("");

  const [img_promotion, setImg_promotion] = useState({});
  const [imagePreviewpromotion, setImagePreviewpromotion] = useState(null);
  const [imagepromotionBackup, setImagepromotionBackup] = useState({});
  const [checkimagepromotion, setCheckimagepromotion] = useState(false);

  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));

  useEffect(() => {
    clearForm();
    if (getId != null) {
      const findone = allPromotion.find((obj) => {
        return obj.id === getId;
      });
      setForm(findone);
    }
  }, []);

  const setForm = (findone) => {
    setContent_txt(findone.content_txt);
    setStatus(findone.status === 0 ? true : false);
    setImagePreviewpromotion(
      findone.img_promotion !== null
        ? `${URL_HOST}${findone.img_promotion}`
        : null,
    );
    setImagepromotionBackup(findone.img_promotion);
  };

  const clearForm = () => {
    setContent_txt("");
    setStatus(true);
    setImagePreviewpromotion(null);
    setImagepromotionBackup({});
  };

  const handleDelImagePromotion = (e) => {
    setImg_promotion({});
    setImagePreviewpromotion(null);
    setCheckimagepromotion(true);
  };

  const handleUploadImagePromotion = async (e) => {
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
    const file = await fitImage(input.files[0], IMAGE_SPECS.promotion);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {

      setImg_promotion(file);
      
      setImagePreviewpromotion(reader.result);
      setCheckimagepromotion(true);
    };
    reader.readAsDataURL(file);
  };

  // The server explains a refused reply text in Thai (code REPLY_TEXT); show that instead of a generic error.
  const saveError = (err) => {
    const data = err?.response?.data;
    OpenNotification({
      message: data?.code === "REPLY_TEXT" && data.message ? data.message : `${t("an_error_occurred")}`,
      type: 4,
    });
  };

  const CreatePromotion = async () => {
    if (content_txt.trim() === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");
    Swal.fire({
      title: `${t("loading")}`,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });
    const formData = new FormData();
    formData.append("img_promotion", img_promotion);
    formData.append("content_txt", content_txt);
    formData.append("status", status ? 0 : 1);
    formData.append("ownerId", ownerId);
    
    await apiForm
      .post(`api/promotion/addPromotion`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalPromotion();
        get_AllPromotion();
        return res.data;
      })
      .catch(saveError);
    Swal.close();
  };
  const UpdatePromotion = async () => {
    if (content_txt.trim() === "" || imagePreviewpromotion === null) {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");
    Swal.fire({
      title: `${t("loading")}`,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimagepromotion && typeof imagepromotionBackup === "string") {
        await apiauth.post(`api/promotion/deleteimagePromotion`, { id: getId });
      }
    } catch (e) {}

    const formData = new FormData();
    formData.append("img_promotion", img_promotion);
    formData.append("id", getId);
    formData.append("content_txt", content_txt);
    formData.append("status", status ? 0 : 1);
    formData.append("checkimagepromotion", checkimagepromotion);

    await apiForm
      .put(`api/promotion/updatePromotion`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalPromotion();
        get_AllPromotion();

        return res.data;
      })
      .catch(saveError);
    Swal.close();
  };

  return (
    <Modal
      style={{
        top: 10,
      }}
      title={getId === null ? `${t("add")}` : `${t("edit")}`}
      open={isModalPromotion}
      onOk={showModalPromotion}
      onCancel={showModalPromotion}
      width={700}
      key={0}
      footer={[
        <Button key="cancel" onClick={showModalPromotion}>
          {t("cancel")}
        </Button>,
        getId === null ? (
          <Button
            key="save"
            type="primary"
            onClick={CreatePromotion}
            disabled={readOnly()}
          >
            {t("save")}
          </Button>
        ) : (
          <Button
            key="save"
            type="primary"
            onClick={UpdatePromotion}
            disabled={readOnly()}
          >
            {t("edit")}
          </Button>
        ),
      ]}
    >
      <div className="w-full" style={{ padding: "8px 0 16px" }}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div
            className="col-span-1"
            style={{
              background: "var(--surface-sunk)",
              border: "1px solid var(--line-soft)",
              borderRadius: 10,
            }}
          >
            <div style={{ margin: 16 }}>
              <div
                className="flex items-center justify-between"
                style={{ marginBottom: 8 }}
              >
                <label
                  style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" }}
                >
                  {t("size")} <span className="num">1:1</span>
                </label>
                <Button
                  size="small"
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  aria-label={t("delete")}
                  onClick={handleDelImagePromotion}
                />
              </div>

              <div className="flex items-center justify-center w-full">
                {imagePreviewpromotion ? (
                  <img
                    className="rounded-sm object-cover h-[300px] w-[300px]"
                    src={imagePreviewpromotion && imagePreviewpromotion}
                    alt="iconCamp"
                  />
                ) : (
                  <label
                    className="flex flex-col h-[300px] w-[300px] cursor-pointer"
                    style={{
                      background: "var(--surface)",
                      border: "1px dashed var(--line)",
                      borderRadius: 8,
                    }}
                  >
                    <div className="flex flex-col items-center justify-center my-auto">
                      <UploadOutlined
                        aria-hidden="true"
                        style={{ fontSize: 24, color: "var(--ink-400)" }}
                      />
                      <p
                        style={{
                          fontSize: 13,
                          color: "var(--ink-500)",
                          margin: "8px 0 0",
                        }}
                      >
                        {t("upload_image")}
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/png, image/jpeg,image/webp"
                      className="opacity-0"
                      name="icongame"
                      onChange={handleUploadImagePromotion}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
          <div className="col-span-1">
            <div
              className="flex flex-wrap gap-6"
              style={{
                padding: "8px 16px",
                background: "var(--surface-sunk)",
                border: "1px solid var(--line-soft)",
                borderRadius: 8,
              }}
            >
              <div className="w-ful flex items-center gap-3">
                <p
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: "var(--ink-500)",
                    margin: 0,
                  }}
                >
                  {t("status")}
                </p>

                <Switch
                  checkedChildren={t("enable")}
                  unCheckedChildren={t("disable")}
                  checked={status}
                  onChange={(e) => {
                    setStatus(!status);
                  }}
                />
              </div>
            </div>
            <div className="grid gap-2" style={{ marginTop: 16 }}>
              <div className="w-full">
                <div className="w-full justify-start">
                  <p
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: "var(--ink-500)",
                      margin: "0 0 6px",
                    }}
                  >
                    {t("reply_message")}{" "}
                    <span
                      className="num"
                      style={{ color: content_txt.length > REPLY_MAX ? "var(--red-ink)" : "var(--ink-400)" }}
                    >
                      ({content_txt.length}/{REPLY_MAX})
                    </span>
                  </p>
                  <Input.TextArea
                    name="reply_message"
                    rows="13"
                    value={content_txt}
                    maxLength={REPLY_MAX}
                    onChange={(e) => setContent_txt(e.target.value)}
                    className="w-full"
                    placeholder={t("reply_message")}
                  ></Input.TextArea>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {msgErr1 ? <ErrorMessage message={msgErr1} /> : <></>}
    </Modal>
  );
}

export default AddPromotion;
