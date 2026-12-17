import React, { useState, useEffect } from "react";
import { IMAGE_MAX_MB, tooBig } from "../../../ui/upload";
import { fitImage, IMAGE_SPECS } from "../../../ui/ImageFit";
import { Button, Input, Modal, Switch } from "antd";
import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import OpenNotification from "../../../Toast/OpenNotification";
import apiForm from "../../../config/apiForm";
import config from "../../../config/configapi";
import API_URL from "../../../config/api";
import { useTranslation } from "react-i18next";
import apiauth from "../../../config/apiauth";

const dropzoneStyle = {
  position: "relative",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  width: 112,
  height: 112,
  border: "1px dashed var(--line)",
  borderRadius: 8,
  background: "var(--surface)",
  color: "var(--ink-400)",
  fontSize: 12,
  cursor: "pointer",
};

function AddCampModal({
  isModalVisible,
  showModal,
  get_allProvider,
  getId,
  allProvider,
}) {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [provider_name, setProvider_name] = useState("");
  const [status, setStatus] = useState(true);
  const [msgErr1, setMsgErr1] = useState("");

  const [img_provider, setImg_provider] = useState({});
  const [imagePreviewprovider, setImagePreviewProvider] = useState(null);
  const [imageProviderBackup, setImgProviderBackup] = useState({});
  const [checkimageProvider, setCheckimageProvider] = useState(false);



  useEffect(() => {
    clearForm();

    if (getId != null) {
      const findone = allProvider.find((obj) => {
        return obj.id === getId;
      });
      setForm(findone);
    }
  }, [getId]);

  const setForm = (findone) => {
    setProvider_name(findone.provider_name);
    // setStatus(findone.status === 1 ? true : false);
    setImagePreviewProvider(
      findone.img_provider !== null ? `${URL_HOST}${findone.img_provider}` : null
    );
    setImgProviderBackup(findone.img_provider);

  };
  const clearForm = () => {
    setProvider_name("");
    setStatus(true);
    setImg_provider({});
    setImagePreviewProvider(null);
    setImgProviderBackup({});
    setCheckimageProvider(false);
  };

  const CreateCamp = async () => {
    if (provider_name === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");

    const formData = new FormData();
    formData.append("img_provider", img_provider);
    formData.append("provider_name", provider_name);


    await apiForm
      .post(`api/game_provider/addProvider`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModal();
        get_allProvider();
        return res.data;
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
  const UpdateCamp = async () => {
    if (provider_name === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimageProvider && typeof imageProviderBackup === "string") {
        await apiauth.post(`api/game_provider/deleteimageProvider`, { id: getId });
      }
    } catch (e) {}

    const formData = new FormData();
    formData.append("img_provider", img_provider);
    formData.append("id", getId);
    formData.append("provider_name", provider_name);
    formData.append("checkimageProvider", checkimageProvider);
    // formData.append("status", status ? 1 : 0);

    await apiForm
      .put(`api/game_provider/updateProvider`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModal();
        get_allProvider();
        return res.data;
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
  const handleDelImageProvider = (e) => {
    setImg_provider({});
    setImagePreviewProvider(null);
    setCheckimageProvider(true);
  };

  const handleUploadImageProvider = async (e) => {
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
    const file = await fitImage(input.files[0], IMAGE_SPECS.provider);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setImg_provider(file);
      setImagePreviewProvider(reader.result);
      setCheckimageProvider(true);
    };
    reader.readAsDataURL(file);
  };


  return (
    <Modal
      title={getId === null ? `${t("add_game_camps")}`:`${t("edit_game_camp")}`}
      open={isModalVisible}
      onOk={showModal}
      onCancel={showModal}
      width={600}
      key={0}
      footer={[
        <Button key="cancel" onClick={showModal}>
          {t("cancel")}
        </Button>,
        getId === null ? (
          <Button key="create" type="primary" onClick={CreateCamp}>
            {t("save")}
          </Button>
        ) : (
          <Button key="update" type="primary" onClick={UpdateCamp}>
            {t("save")}
          </Button>
        ),
      ]}
    >
      <div className="w-full" style={{ paddingTop: 8 }}>
        {msgErr1 ? (
          <div className="lb-auth-error" role="alert">
            {msgErr1}
          </div>
        ) : (
          <></>
        )}
        <div className="flex flex-col sm:flex-row" style={{ gap: 20 }}>
          <div
            style={{
              flex: "none",
              padding: 12,
              border: "1px solid var(--line)",
              borderRadius: 10,
              background: "var(--surface-sunk)",
            }}
          >
            <div
              className="flex items-center justify-between"
              style={{ gap: 8, marginBottom: 8 }}
            >
              <span
                style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" }}
              >
                {t("upload_icon_game_camp")}
              </span>
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                aria-label="ลบรูป"
                title="ลบรูป"
                onClick={handleDelImageProvider}
              />
            </div>

            <div className="flex items-center justify-center w-full">
              {imagePreviewprovider ? (
                <img
                  className="rounded-sm h-28 w-28"
                  src={imagePreviewprovider && imagePreviewprovider}
                  alt="iconCamp"
                />
              ) : (
                <label style={dropzoneStyle}>
                  <UploadOutlined style={{ fontSize: 20 }} aria-hidden="true" />
                  <span>{t("select_image_file")}</span>
                  <input
                    type="file"
                    accept="image/png, image/jpeg,image/webp"
                    className="lb-visually-hidden"
                    name="icongame"
                    onChange={handleUploadImageProvider}
                  />
                </label>
              )}
            </div>
          </div>

          <div style={{ flex: "1 1 auto", minWidth: 0 }}>
            <label className="lb-field">
              <span>{t("game_camp_name")}</span>
              <Input
                value={provider_name}
                onChange={(e) => setProvider_name(e.target.value)}
                aria-describedby="outlined-weight-helper-text"
                autoComplete="off"
              />
            </label>
            <div className="lb-field">
              <span>{t("status")}</span>
              <Switch
                checked={status}
                disabled
                onChange={(e) => {
                  setStatus(!status);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default AddCampModal;
