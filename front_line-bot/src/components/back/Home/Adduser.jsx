import React, { useState, useEffect } from "react";
import { IMAGE_MAX_MB, tooBig } from "../../../ui/upload";
import { fitImage, IMAGE_SPECS } from "../../../ui/ImageFit";
import { Modal, DatePicker, Button, Input, Switch, Select } from "antd";
import UrlInput, { stripScheme } from "../../../ui/UrlInput";
import { LanguageSelect, ImageOptionSelect } from "../../../ui/PanelSelect";
import {
  DeleteOutlined,
  SaveOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";

import config from "../../../config/configapi";
import apiForm from "../../../config/apiForm";
import apiauth from "../../../config/apiauth";
import dayjs from "dayjs";
import { LazyLoadImage } from "react-lazy-load-image-component";

// Panel styling for the add/edit-customer modal.
const sectionTitle = {
  fontSize: 15,
  fontWeight: 600,
  color: "var(--ink-900)",
  margin: "0 0 12px",
};
const sectionFirst = { marginTop: 0 };
const sectionGap = {
  marginTop: 20,
  paddingTop: 20,
  borderTop: "1px solid var(--line-soft)",
};
const colorBox = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  height: 40,
  padding: "0 10px 0 6px",
  border: "1px solid var(--field-line)",
  borderRadius: 8,
  background: "#fff",
  cursor: "pointer",
};
const colorSwatch = {
  width: 32,
  height: 26,
  padding: 0,
  border: 0,
  background: "transparent",
  cursor: "pointer",
};
const colorValue = { fontSize: 13, color: "var(--ink-500)" };
const tileFrame = {
  height: 128,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 8,
  background: "var(--surface-sunk)",
  overflow: "hidden",
};

// One image slot: label, size hint, delete, and either the uploaded image or an upload target.
function ImageTile({
  label,
  hint,
  preview,
  square,
  inputName,
  onUpload,
  onDelete,
  uploadText,
  deleteLabel,
}) {
  return (
    <div
      style={{
        border: "1px solid var(--line)",
        borderRadius: 10,
        background: "#fff",
        padding: 12,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-500)" }}
          >
            {label}
          </div>
          <div style={{ fontSize: 12, color: "var(--ink-400)" }}>{hint}</div>
        </div>
        <Button
          type="text"
          size="small"
          danger
          icon={<DeleteOutlined />}
          aria-label={deleteLabel}
          title={deleteLabel}
          onClick={onDelete}
        />
      </div>
      {preview ? (
        <div style={tileFrame}>
          <LazyLoadImage
            className={
              square
                ? "rounded-sm h-28 w-28 object-cover aspect-[1/1] object-center"
                : "rounded-sm h-32 max-w-full object-cover aspect-[16/9] object-center"
            }
            src={preview}
            alt={label}
          />
        </div>
      ) : (
        <label
          className="border border-dashed border-[#dde3ea] hover:border-[#5b6b81] focus-within:border-[#0e1a2b]"
          style={{
            ...tileFrame,
            flexDirection: "column",
            position: "relative",
            gap: 6,
            cursor: "pointer",
            color: "var(--ink-400)",
          }}
        >
          <UploadOutlined style={{ fontSize: 20 }} />
          <span style={{ fontSize: 13 }}>{uploadText}</span>
          <input
            type="file"
            accept="image/png, image/jpeg,image/webp"
            className="sr-only"
            name={inputName}
            onChange={onUpload}
          />
        </label>
      )}
    </div>
  );
}

function Adduser({ isModalUser, showModalUser, getId, get_Alluser, allUser }) {
  const URL_HOST = `${config.API_SERVER}`;
  const { t } = useTranslation();
  const [msgErr1, setMsgErr1] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [themeColor, setThemeColor] = useState("#000000");
  const [language, setLanguage] = useState("TH");
  const [header_txt, setHeader_txt] = useState("");
  const [contant_txt, setContant_txt] = useState("");
  const [status, setStatus] = useState(true);
  const [url_login, setUrl_login] = useState("");
  const [url_register, setUrl_register] = useState("");

  const [imageLogo, setImageLogo] = useState({});
  const [imagePreviewLogo, setImagePreviewLogo] = useState(null);
  const [imageLogoBackup, setImageLogoBackup] = useState({});
  const [checkimageLogo, setCheckimageLogo] = useState(false);

  const [imageIcon, setImageIcon] = useState({});
  const [imagePreviewIcon, setImagePreviewIcon] = useState(null);
  const [imageIconBackup, setImageIconBackup] = useState({});
  const [checkimageIcon, setCheckimageIcon] = useState(false);

  const [imageFirstCard, setImageFirstCard] = useState({});
  const [imagePreviewFirstCard, setImagePreviewFirstCard] = useState(null);
  const [imageFirstCardBackup, setImageFirstCardBackup] = useState({});
  const [checkimageFirstCard, setCheckimageFirstCard] = useState(false);

  const [loading, setLoading] = useState(true);
  const [AllButton, setAllButton] = useState([]);
  const [loginButtonId, setLoginButtonId] = useState("");
  const [registerButtonId, setRegisterButtonId] = useState("");

  const [plan, setPlan] = useState("trial");
  const [plans, setPlans] = useState([]);
  const [expiresDate, setExpiresDate] = useState(dayjs().add(30, "day"));
  const [expiresDateNum, setExpiresDateNum] = useState(30);
  const [note, setNote] = useState("");

  useEffect(() => {
    get_AllButton();
    get_Plans();
    clearForm();
    if (getId != null) {
      const findone = allUser.find((obj) => {
        return obj.id === getId;
      });
      console.log(findone);

      setForm(findone);
    }
  }, []);

  const setForm = (findone) => {
    setName(findone.name);
    setUsername(findone.username);
    setPassword("");
    setThemeColor(findone.theme_color);
    setLanguage(findone.language);
    setHeader_txt(findone.header_txt);
    setContant_txt(findone.contant_txt);
    setUrl_login(stripScheme(findone.url_login));
    setUrl_register(stripScheme(findone.url_register));
    setLoginButtonId(findone.buttonLoginId || "");
    setRegisterButtonId(findone.buttonRegisId || "");

    setStatus(findone.status === 0 ? true : false);
    setImagePreviewLogo(
      findone.img_logo !== null ? `${URL_HOST}${findone.img_logo}` : null,
    );
    setImageLogoBackup(findone.img_logo);

    setImagePreviewIcon(
      findone.img_icon !== null ? `${URL_HOST}${findone.img_icon}` : null,
    );
    setImageIconBackup(findone.img_icon);

    setImagePreviewFirstCard(
      findone.img_firstcard !== null
        ? `${URL_HOST}${findone.img_firstcard}`
        : null,
    );
    setImageFirstCardBackup(findone.img_firstcard);
  };

  const clearForm = () => {
    setName("");
    setUsername("");
    setPassword("");
    setThemeColor("#000000");
    setLanguage("");
    setHeader_txt("");
    setContant_txt("");
    setUrl_login("");
    setUrl_register("");
    setLoginButtonId("");
    setRegisterButtonId("");

    setImageLogo({});
    setImagePreviewLogo(null);
    setImageLogoBackup({});
    setCheckimageLogo(false);

    setImageIcon({});
    setImagePreviewIcon(null);
    setImageIconBackup({});
    setCheckimageIcon(false);

    setImageFirstCard({});
    setImagePreviewFirstCard(null);
    setImageFirstCardBackup({});
    setCheckimageFirstCard(false);

    setPlan("trial");
    setExpiresDate(dayjs().add(30, "day"));
    setExpiresDateNum(30);
    setNote("");
  };

  const handleUploadImageLogo = async (e) => {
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
    const file = await fitImage(input.files[0], IMAGE_SPECS.logo);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageLogo(file);
      setImagePreviewLogo(reader.result);
      setCheckimageLogo(true);
    };
    reader.readAsDataURL(file);
  };
  const handleUploadImageIcon = async (e) => {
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
    const file = await fitImage(input.files[0], IMAGE_SPECS.icon);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageIcon(file);
      setImagePreviewIcon(reader.result);
      setCheckimageIcon(true);
    };
    reader.readAsDataURL(file);
  };
  const handleUploadImageFirstCard = async (e) => {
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
    const file = await fitImage(input.files[0], IMAGE_SPECS.firstcard);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageFirstCard(file);
      setImagePreviewFirstCard(reader.result);
      setCheckimageFirstCard(true);
    };
    reader.readAsDataURL(file);
  };

  const handleDelLogo = (e) => {
    setImageLogo({});
    setImagePreviewLogo(null);
    setCheckimageLogo(true);
  };
  const handleDelIcon = (e) => {
    setImageIcon({});
    setImagePreviewIcon(null);
    setCheckimageIcon(true);
  };
  const handleDelFirstCard = (e) => {
    setImageFirstCard({});
    setImagePreviewFirstCard(null);
    setCheckimageFirstCard(true);
  };

  const CreateUser = async () => {
    if (username.trim() !== "" && password.length < 6) {
      setMsgErr1("รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (name === "" || username.trim() === "" || loginButtonId === "" || registerButtonId === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");
    const formData = new FormData();
    formData.append("img_logo", imageLogo);
    formData.append("img_icon", imageIcon);
    formData.append("img_firstcard", imageFirstCard);
    formData.append("name", name);
    formData.append("username", username);
    formData.append("password", password);
    formData.append("theme_color", themeColor);
    formData.append("status", status ? 0 : 1);
    formData.append("header_txt", header_txt);
    formData.append("contant_txt", contant_txt);
    formData.append("language", language);
    formData.append("url_login", url_login);
    formData.append("url_register", url_register);
    formData.append("buttonLoginId", loginButtonId);
    formData.append("buttonRegisId", registerButtonId);
    formData.append("subscription_status", plan);
    formData.append(
      "subscription_expires_at",
      expiresDate ? expiresDate.format("YYYY-MM-DD") : null,
    );
    formData.append("note", note);

    await apiForm
      .post(`api/owner/addOwner`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalUser();
        get_Alluser();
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
  const UpdateUser = async () => {
    if (name === "" || loginButtonId === "" || registerButtonId === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimageLogo && typeof imageLogoBackup === "string") {
        await apiauth.post(`api/owner/deleteimageLogo`, { id: getId });
      }
    } catch (e) {}
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimageIcon && typeof imageIconBackup === "string") {
        await apiauth.post(`api/owner/deleteimageIcon`, { id: getId });
      }
    } catch (e) {}
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimageFirstCard && typeof imageFirstCardBackup === "string") {
        await apiauth.post(`api/owner/deleteimageFirstcard`, { id: getId });
      }
    } catch (e) {}
    const formData = new FormData();
    formData.append("id", getId);
    formData.append("img_logo", imageLogo);
    formData.append("img_icon", imageIcon);
    formData.append("img_firstcard", imageFirstCard);
    formData.append("checkimagelogo", checkimageLogo);
    formData.append("checkimageicon", checkimageIcon);
    formData.append("checkimagefirstcard", checkimageFirstCard);
    formData.append("name", name);
    formData.append("username", username);
    formData.append("password", password);
    formData.append("theme_color", themeColor);
    formData.append("status", status ? 0 : 1);
    formData.append("header_txt", header_txt);
    formData.append("contant_txt", contant_txt);
    formData.append("language", language);
    formData.append("url_login", url_login);
    formData.append("url_register", url_register);
    formData.append("buttonLoginId", loginButtonId);
    formData.append("buttonRegisId", registerButtonId);
    await apiForm
      .put(`api/owner/updateOwner`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalUser();
        get_Alluser();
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

  // Plan choices come from the plans table the operator edits under Plans.
  const get_Plans = async () => {
    try {
      const res = await apiauth.get("api/subscription/plans");
      const list = (res.data || []).filter((p) => p.is_active);
      setPlans(list);
      if (list.length && !list.some((p) => p.code === "trial")) setPlan(list[0].code);
    } catch (e) {}
  };
  const onChangePlan = (code) => {
    setPlan(code);
    const p = plans.find((x) => x.code === code);
    if (p && p.duration_days) {
      setExpiresDateNum(p.duration_days);
      setExpiresDate(dayjs().add(p.duration_days, "day"));
    }
  };

  const get_AllButton = async () => {
    setLoading(true);
    await apiauth
      .get(`api/button/AllButton`)
      .then((res) => {
        const getallbtn = res.data;
        if (getallbtn.length !== 0) {
          setAllButton(getallbtn);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoading(false);
  };
  const onChangeDate = (date) => {
    if (date) {
      setExpiresDate(date);
      const diffDays = date.startOf("day").diff(dayjs().startOf("day"), "day");
      setExpiresDateNum(diffDays);
    }
  };

  const onChangeExpiresDateNum = (e) => {
    const num = parseInt(e.target.value, 10);
    setExpiresDateNum(e.target.value);
    if (!isNaN(num)) {
      setExpiresDate(dayjs().add(num, "day"));
    }
  };
  return (
    <Modal
      style={{
        top: 24,
      }}
      title={getId === null ? `เพิ่มลูกค้า` : `แก้ไขลูกค้า`}
      open={isModalUser}
      onOk={showModalUser}
      onCancel={showModalUser}
      width={760}
      key={0}
      footer={[
        <Button key="cancel" onClick={showModalUser}>
          {t("cancel")}
        </Button>,
        getId === null ? (
          <Button
            key="create"
            type="primary"
            icon={<SaveOutlined />}
            onClick={CreateUser}
          >
            {t("save")}
          </Button>
        ) : (
          <Button
            key="update"
            type="primary"
            icon={<SaveOutlined />}
            onClick={UpdateUser}
          >
            {t("edit")}
          </Button>
        ),
      ]}
    >
      <div className="w-full" style={{ paddingTop: 8 }}>
        {getId !== null ? (
          <></>
        ) : (
          <section style={sectionFirst}>
            <h3 style={sectionTitle}>แพ็กเกจและวันหมดอายุ</h3>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-x-3">
              <div className="lb-field min-w-0">
                <span id="plan-select-label">Plan</span>
                <Select
                  aria-labelledby="plan-select-label"
                  style={{ width: "100%" }}
                  value={plan}
                  onChange={(value) => onChangePlan(value)}
                  options={(plans.length ? plans : [{ code: "trial", name: "trial" }]).map((p) => ({
                    value: p.code,
                    label: p.name,
                  }))}
                />
              </div>
              <div className="lb-field min-w-0">
                <span>วันหมดอายุ</span>
                <DatePicker
                  onChange={onChangeDate}
                  value={expiresDate}
                  defaultValue={dayjs().add(30, "day")}
                  className="num"
                  style={{ width: "100%" }}
                />
              </div>
              <label className="lb-field" style={{ width: 120 }}>
                <span>จำนวนวัน</span>
                <Input
                  value={expiresDateNum}
                  onChange={onChangeExpiresDateNum}
                  className="num"
                  autoComplete="off"
                  placeholder="จำนวนวัน"
                  addonAfter="วัน"
                />
              </label>
            </div>
            <label className="lb-field" style={{ marginBottom: 0 }}>
              <span>{t("note")}</span>
              <Input.TextArea
                name="Note"
                rows={1}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note"
              />
            </label>
          </section>
        )}

        {/* account */}
        <section style={getId !== null ? sectionFirst : sectionGap}>
          <h3 style={sectionTitle}>บัญชีลูกค้า</h3>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-x-3">
            <label className="lb-field min-w-0">
              <span>ชื่อเว็บ</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </label>
            <div className="lb-field">
              <span>{t("status")}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 8, height: 40 }}>
                <Switch
                  name="status"
                  checked={status}
                  aria-label={t("status")}
                  onChange={(e) => {
                    setStatus(!status);
                  }}
                />
                <span style={{ color: "var(--ink-500)", whiteSpace: "nowrap" }}>
                  {status ? "เปิดใช้งาน" : "ปิดใช้งาน"}
                </span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <label className="lb-field min-w-0" style={{ marginBottom: 0 }}>
              <span>Username</span>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label className="lb-field min-w-0" style={{ marginBottom: 0 }}>
              <span>Password</span>
              <Input
                type="password"
                autoComplete="new-password"
                placeholder={getId === null ? "อย่างน้อย 6 ตัวอักษร" : "เว้นว่างไว้ = ใช้รหัสเดิม"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* images */}
        <section style={sectionGap}>
          <h3 style={sectionTitle}>{t("image")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.6fr_1.6fr] gap-3">
            <ImageTile
              label={t("icon")}
              hint={<span className="num">512x512</span>}
              preview={imagePreviewIcon}
              square
              inputName="icongame"
              onUpload={handleUploadImageIcon}
              onDelete={handleDelIcon}
              uploadText={t("select_image_file")}
              deleteLabel={`ลบ ${t("icon")}`}
            />
            <ImageTile
              label="Logo"
              hint={<span className="num">16:9</span>}
              preview={imagePreviewLogo}
              inputName="imagedriving"
              onUpload={handleUploadImageLogo}
              onDelete={handleDelLogo}
              uploadText={t("select_image_file")}
              deleteLabel="ลบ Logo"
            />
            <ImageTile
              label="รูปแรก"
              hint={<span className="num">16:9</span>}
              preview={imagePreviewFirstCard}
              inputName="imagedriving"
              onUpload={handleUploadImageFirstCard}
              onDelete={handleDelFirstCard}
              uploadText={t("select_image_file")}
              deleteLabel="ลบรูปแรก"
            />
          </div>
        </section>

        {/* flex look */}
        <section style={sectionGap}>
          <h3 style={sectionTitle}>หน้าตา Flex</h3>
          <div className="grid grid-cols-[auto_1fr] gap-x-3">
            <div className="lb-field">
              <span>ธีมสี</span>
              <label className="lb-field-box" style={colorBox}>
                <input
                  type="color"
                  onChange={(e) => setThemeColor(e.target.value)}
                  name="favcolor"
                  value={themeColor}
                  aria-label="ธีมสี"
                  style={colorSwatch}
                />
                <span className="num" style={colorValue}>
                  {themeColor}
                </span>
              </label>
            </div>
            <div className="lb-field min-w-0">
              <span id="language-select-label">ภาษา</span>
              <LanguageSelect
                aria-labelledby="language-select-label"
                value={language}
                onChange={(value) => setLanguage(value)}
              />
            </div>
          </div>
          <label className="lb-field">
            <span>หัวข้อ</span>
            <Input.TextArea
              name="header_txt"
              rows={1}
              value={header_txt}
              onChange={(e) => setHeader_txt(e.target.value)}
              placeholder="หัวข้อ"
            />
          </label>
          <label className="lb-field" style={{ marginBottom: 0 }}>
            <span>เนื้อหา</span>
            <Input.TextArea
              name="contant_txt"
              rows={5}
              value={contant_txt}
              onChange={(e) => setContant_txt(e.target.value)}
              placeholder="เนื้อหา"
            />
          </label>
        </section>

        {/* links and buttons */}
        <section style={sectionGap}>
          <h3 style={sectionTitle}>ลิงก์และปุ่ม</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <label className="lb-field min-w-0">
              <span>Login URL</span>
              <UrlInput value={url_login} onChange={setUrl_login} placeholder="yourweb.com/login" />
            </label>
            <label className="lb-field min-w-0">
              <span>Register URL</span>
              <UrlInput value={url_register} onChange={setUrl_register} placeholder="yourweb.com/register" />
            </label>

            <div className="lb-field min-w-0" style={{ marginBottom: 0 }}>
              <span id="login-button-select-label">Login Button</span>
              <ImageOptionSelect
                aria-labelledby="login-button-select-label"
                value={loginButtonId}
                onChange={(value) => setLoginButtonId(value)}
                items={AllButton}
                src={(item) => `${URL_HOST}${item.img_button}`}
                alt={() => "login button"}
              />
            </div>

            <div className="lb-field min-w-0" style={{ marginBottom: 0 }}>
              <span id="register-button-select-label">Register Button</span>
              <ImageOptionSelect
                aria-labelledby="register-button-select-label"
                value={registerButtonId}
                onChange={(value) => setRegisterButtonId(value)}
                items={AllButton}
                src={(item) => `${URL_HOST}${item.img_button}`}
                alt={() => "register button"}
              />
            </div>
          </div>
        </section>
      </div>
      {msgErr1 ? (
        <div className="lb-auth-error" role="alert" style={{ margin: "16px 0 0" }}>
          {msgErr1}
        </div>
      ) : (
        <></>
      )}
    </Modal>
  );
}

export default Adduser;
