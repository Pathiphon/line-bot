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
import { useCopy } from "../../../ui/copy";
import useSave, { saveProblem } from "../../../ui/useSave";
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
}) {
  const { c } = useCopy();
  const deleteLabel = c("kw_del", { name: label });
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
          <span style={{ fontSize: 13 }}>{c("ad_image_pick")}</span>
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
  const { c } = useCopy();
  const [saving, save] = useSave();
  const [buttonsFailed, setButtonsFailed] = useState(false);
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
  const [checkimageLogo, setCheckimageLogo] = useState(false);

  const [imageIcon, setImageIcon] = useState({});
  const [imagePreviewIcon, setImagePreviewIcon] = useState(null);
  const [checkimageIcon, setCheckimageIcon] = useState(false);

  const [imageFirstCard, setImageFirstCard] = useState({});
  const [imagePreviewFirstCard, setImagePreviewFirstCard] = useState(null);
  const [checkimageFirstCard, setCheckimageFirstCard] = useState(false);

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

    setImagePreviewIcon(
      findone.img_icon !== null ? `${URL_HOST}${findone.img_icon}` : null,
    );

    setImagePreviewFirstCard(
      findone.img_firstcard !== null
        ? `${URL_HOST}${findone.img_firstcard}`
        : null,
    );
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
    setCheckimageLogo(false);

    setImageIcon({});
    setImagePreviewIcon(null);
    setCheckimageIcon(false);

    setImageFirstCard({});
    setImagePreviewFirstCard(null);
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
        message: c("sv_image_big", { n: IMAGE_MAX_MB }),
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
        message: c("sv_image_big", { n: IMAGE_MAX_MB }),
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
        message: c("sv_image_big", { n: IMAGE_MAX_MB }),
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

  const PASSWORD_MIN = 6;
  const close = () => !saving && showModalUser();
  // Both requests send the pictures with the form; the server removes a replaced one once the row is saved.
  const send = (request, done) =>
    save(async () => {
      try {
        await request();
      } catch (err) {
        setMsgErr1(err.response?.data?.code === "NAME_TAKEN" ? c("cf_taken") : saveProblem(c, err));
        return;
      }
      OpenNotification({ message: done, type: 1 });
      showModalUser();
      get_Alluser();
    });
  const CreateUser = () => {
    if (username.trim() !== "" && password.length < PASSWORD_MIN) {
      setMsgErr1(c("cf_short", { n: PASSWORD_MIN }));
      return;
    }
    if (name === "" || username.trim() === "" || loginButtonId === "" || registerButtonId === "") {
      setMsgErr1(c("cf_need"));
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

    send(() => apiForm.post("api/owner/addOwner", formData), c("cf_added"));
  };
  const UpdateUser = () => {
    if (name === "" || loginButtonId === "" || registerButtonId === "") {
      setMsgErr1(c("cf_need"));
      return;
    }
    setMsgErr1("");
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
    send(() => apiForm.put("api/owner/updateOwner", formData), c("saved"));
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
    try {
      const { data } = await apiauth.get("api/button/AllButton");
      setAllButton(data);
      setButtonsFailed(false);
    } catch {
      setButtonsFailed(true);
    }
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
      title={c(getId === null ? "cf_add" : "cf_edit")}
      open={isModalUser}
      onCancel={close}
      width={760}
      key={0}
      footer={[
        <Button key="cancel" disabled={saving} onClick={close}>
          {c("cancel")}
        </Button>,
        <Button key="save" type="primary" icon={<SaveOutlined />} loading={saving} onClick={getId === null ? CreateUser : UpdateUser}>
          {c("save")}
        </Button>,
      ]}
    >
      <div className="w-full" style={{ paddingTop: 8 }}>
        {getId !== null ? (
          <></>
        ) : (
          <section style={sectionFirst}>
            <h3 style={sectionTitle}>{c("cf_plan_title")}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-x-3">
              <div className="lb-field min-w-0">
                <span id="plan-select-label">{c("cf_plan")}</span>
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
                <span>{c("cf_expires")}</span>
                <DatePicker
                  onChange={onChangeDate}
                  value={expiresDate}
                  defaultValue={dayjs().add(30, "day")}
                  className="num"
                  style={{ width: "100%" }}
                />
              </div>
              <label className="lb-field" style={{ width: 120 }}>
                <span>{c("cf_days")}</span>
                <Input
                  value={expiresDateNum}
                  onChange={onChangeExpiresDateNum}
                  className="num"
                  autoComplete="off"
                  placeholder={c("cf_days")}
                  addonAfter={c("cf_day")}
                />
              </label>
            </div>
            <label className="lb-field" style={{ marginBottom: 0 }}>
              <span>{c("cf_note")}</span>
              <Input.TextArea
                name="Note"
                rows={1}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={c("cf_note")}
              />
            </label>
          </section>
        )}

        {/* account */}
        <section style={getId !== null ? sectionFirst : sectionGap}>
          <h3 style={sectionTitle}>{c("cf_account")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-x-3">
            <label className="lb-field min-w-0">
              <span>{c("cf_site")}</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </label>
            <div className="lb-field">
              <span>{c("cf_status")}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 8, height: 40 }}>
                <Switch
                  name="status"
                  checked={status}
                  aria-label={c("cf_status")}
                  onChange={(e) => {
                    setStatus(!status);
                  }}
                />
                <span style={{ color: "var(--ink-500)", whiteSpace: "nowrap" }}>
                  {c(status ? "cf_on" : "cf_off")}
                </span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <label className="lb-field min-w-0" style={{ marginBottom: 0 }}>
              <span>{c("cf_username")}</span>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label className="lb-field min-w-0" style={{ marginBottom: 0 }}>
              <span>{c("cf_password")}</span>
              <Input
                type="password"
                autoComplete="new-password"
                placeholder={getId === null ? c("cf_pw_new", { n: PASSWORD_MIN }) : c("cf_pw_keep")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* images */}
        <section style={sectionGap}>
          <h3 style={sectionTitle}>{c("cf_images")}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.6fr_1.6fr] gap-3">
            <ImageTile
              label={c("ln_icon")}
              hint={<span className="num">512x512</span>}
              preview={imagePreviewIcon}
              square
              inputName="icongame"
              onUpload={handleUploadImageIcon}
              onDelete={handleDelIcon}
            />
            <ImageTile
              label={c("ln_logo")}
              hint={<span className="num">16:9</span>}
              preview={imagePreviewLogo}
              inputName="imagedriving"
              onUpload={handleUploadImageLogo}
              onDelete={handleDelLogo}
            />
            <ImageTile
              label={c("cf_first")}
              hint={<span className="num">16:9</span>}
              preview={imagePreviewFirstCard}
              inputName="imagedriving"
              onUpload={handleUploadImageFirstCard}
              onDelete={handleDelFirstCard}
            />
          </div>
        </section>

        {/* flex look */}
        <section style={sectionGap}>
          <h3 style={sectionTitle}>{c("cf_look")}</h3>
          <div className="grid grid-cols-[auto_1fr] gap-x-3">
            <div className="lb-field">
              <span>{c("cf_color")}</span>
              <label className="lb-field-box" style={colorBox}>
                <input
                  type="color"
                  onChange={(e) => setThemeColor(e.target.value)}
                  name="favcolor"
                  value={themeColor}
                  aria-label={c("cf_color")}
                  style={colorSwatch}
                />
                <span className="num" style={colorValue}>
                  {themeColor}
                </span>
              </label>
            </div>
            <div className="lb-field min-w-0">
              <span id="language-select-label">{c("cf_lang")}</span>
              <LanguageSelect
                aria-labelledby="language-select-label"
                value={language}
                onChange={(value) => setLanguage(value)}
              />
            </div>
          </div>
          <label className="lb-field">
            <span>{c("cf_head")}</span>
            <Input.TextArea
              name="header_txt"
              rows={1}
              value={header_txt}
              onChange={(e) => setHeader_txt(e.target.value)}
              placeholder={c("cf_head")}
            />
          </label>
          <label className="lb-field" style={{ marginBottom: 0 }}>
            <span>{c("cf_body")}</span>
            <Input.TextArea
              name="contant_txt"
              rows={5}
              value={contant_txt}
              onChange={(e) => setContant_txt(e.target.value)}
              placeholder={c("cf_body")}
            />
          </label>
        </section>

        {/* links and buttons */}
        <section style={sectionGap}>
          <h3 style={sectionTitle}>{c("cf_links")}</h3>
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
              <span id="login-button-select-label">{c("cf_btn_login")}</span>
              <ImageOptionSelect
                aria-labelledby="login-button-select-label"
                value={loginButtonId}
                onChange={(value) => setLoginButtonId(value)}
                items={AllButton}
                src={(item) => `${URL_HOST}${item.img_button}`}
                alt={(item) => c("bt_alt", { n: AllButton.indexOf(item) + 1 })}
              />
            </div>

            <div className="lb-field min-w-0" style={{ marginBottom: 0 }}>
              <span id="register-button-select-label">{c("cf_btn_reg")}</span>
              <ImageOptionSelect
                aria-labelledby="register-button-select-label"
                value={registerButtonId}
                onChange={(value) => setRegisterButtonId(value)}
                items={AllButton}
                src={(item) => `${URL_HOST}${item.img_button}`}
                alt={(item) => c("bt_alt", { n: AllButton.indexOf(item) + 1 })}
              />
            </div>
          </div>
          {buttonsFailed && (
            <div className="lb-field" style={{ margin: "8px 0 0" }}>
              <small className="lb-field-err" role="alert">
                {c("cf_buttons_fail")}{" "}
                <Button type="link" size="small" onClick={get_AllButton}>
                  {c("retry")}
                </Button>
              </small>
            </div>
          )}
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
