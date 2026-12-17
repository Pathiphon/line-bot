import React, { useState, useEffect } from "react";
import { IMAGE_MAX_MB, tooBig } from "../../../ui/upload";
import { fitImage, IMAGE_SPECS } from "../../../ui/ImageFit";
import { Modal, Skeleton, Button, Input } from "antd";
import UrlInput, { stripScheme } from "../../../ui/UrlInput";
import SaveBar from "../../../ui/SaveBar";
import { LanguageSelect, ImageOptionSelect } from "../../../ui/PanelSelect";
import {
  MockAvatar,
  SparkleIcon,
  SearchIcon,
  NotesIcon,
  MoreIcon,
  KeyboardHideIcon,
  CaretUpIcon,
} from "../../../ui/MockIcons";
import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";
import camp_icon from "../../../image/camp_icon.webp";
import slideIMG from "../../../image/slide.png";
import bg_line from "../../../image/line_bg3.jpg";
import game_card from "../../../image/PGS_Treasures of Aztec_1702649286.webp";
import icon_camp from "../../../image/PG-Soft.webp";
import icon_left from "../../../image/GamingLicense-L11.png";
import icon_right from "../../../image/english_thai.png";
import emptyimg_16_9 from "../../../image/emptyimg_16_9.jpg";

import config from "../../../config/configapi";
import apiForm from "../../../config/owner/apiForm";
import apiauth from "../../../config/owner/apiauth";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import { readOnly } from "../../../ui/PageToolbar";

import { LazyLoadImage } from "react-lazy-load-image-component";

// Panel styling for the editing form (the LINE preview on the right keeps its own look).
const sectionTitle = {
  fontSize: 15,
  fontWeight: 600,
  color: "var(--ink-900)",
  margin: "0 0 12px",
};
const sectionGap = {
  marginTop: 20,
  paddingTop: 20,
  borderTop: "1px solid var(--line-soft)",
};

// The text fields as one comparable value: the form is "dirty" when this differs from what was
// loaded (or any picture was replaced or removed).
const snapshot = (v) =>
  JSON.stringify([
    v.theme_color,
    v.language,
    v.header_txt,
    v.contant_txt,
    v.url_login,
    v.url_register,
    v.buttonLoginId,
    v.buttonRegisId,
  ].map((x) => (x == null ? "" : String(x))));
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

function Home() {
  const [getId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));
  const URL_HOST = `${config.API_SERVER}`;
  const { t } = useTranslation();
  const [oneUser, setOneUser] = useState({});
  const [msgErr1, setMsgErr1] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [baseline, setBaseline] = useState(null);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [themeColor, setThemeColor] = useState("#000000");
  const [language, setLanguage] = useState("");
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
  const [loadingOwner, setLoadingOwner] = useState(true);
  const [AllButton, setAllButton] = useState([]);
  const [loginButtonId, setLoginButtonId] = useState("");
  const [registerButtonId, setRegisterButtonId] = useState("");

  useEffect(() => {
    GetOneOwner();
    clearForm();
  }, []);

  // quiet: refresh after a save without swapping the page for the skeleton.
  const GetOneOwner = async (quiet = false) => {
    if (!quiet) {
      setOneUser({});
      setLoadingOwner(true);
    }
    await apiauth
      .get(`api/owner/getoneowner/${getId}`)
      .then((res) => {
        const getalluser = res.data;
        if (getalluser.length !== 0) {
          setOneUser(getalluser);
          setForm(getalluser);
        }
        if (!quiet) get_AllButton();
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoadingOwner(false);
  };

  const setForm = (findone) => {
    setName(findone.name);
    setUsername(findone.username);
    setPassword(findone.password);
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

    // What is on the server now: nothing is pending.
    setImageLogo({});
    setImageIcon({});
    setImageFirstCard({});
    setCheckimageLogo(false);
    setCheckimageIcon(false);
    setCheckimageFirstCard(false);
    setBaseline(
      snapshot({
        ...findone,
        url_login: stripScheme(findone.url_login),
        url_register: stripScheme(findone.url_register),
        buttonLoginId: findone.buttonLoginId || "",
        buttonRegisId: findone.buttonRegisId || "",
      }),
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

  const UpdateUser = async () => {
    if (
      imagePreviewLogo === null ||
      imagePreviewIcon === null ||
      imagePreviewFirstCard === null
    ) {
      setMsgErr1(`${t("pls_include_all_photo")}`);
      return;
    }
    setMsgErr1("");
    setSaving(true);
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimageLogo && typeof imageLogoBackup === "string") {
        await apiauth.post(`api/owner/deleteimageLogoOwner`, {});
      }
    } catch (e) {}
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimageIcon && typeof imageIconBackup === "string") {
        await apiauth.post(`api/owner/deleteimageIconOwner`, {});
      }
    } catch (e) {}
    try {
      // Only an image already saved (a path string) needs removing; the server reads the path itself.
      if (checkimageFirstCard && typeof imageFirstCardBackup === "string") {
        await apiauth.post(`api/owner/deleteimageFirstcardOwner`, {});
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
    formData.append("theme_color", themeColor);
    formData.append("language", language);
    formData.append("header_txt", header_txt);
    formData.append("contant_txt", contant_txt);
    formData.append("url_login", url_login);
    formData.append("url_register", url_register);
    formData.append("buttonLoginId", loginButtonId);
    formData.append("buttonRegisId", registerButtonId);
    await apiForm
      .put(`api/owner/updateOwnerOnly`, formData)
      .then(async (res) => {
        setSavedAt(new Date());
        await GetOneOwner(true);
        return res.data;
      })
      .catch((err) => {
        err.response?.data?.status === 400
          ? OpenNotification({
              message: `${t("there_already_this_name")}`,
              type: 3,
            })
          : OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setSaving(false);
  };

  const dirty =
    baseline !== null &&
    (checkimageLogo ||
      checkimageIcon ||
      checkimageFirstCard ||
      snapshot({
        theme_color: themeColor,
        language,
        header_txt,
        contant_txt,
        url_login,
        url_register,
        buttonLoginId: loginButtonId,
        buttonRegisId: registerButtonId,
      }) !== baseline);

  const get_AllButton = async () => {
    setLoading(true);
    await apiauth
      .get(`api/button/AllButtonOwner`)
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

  const renderSelectedButton = (buttonId, alt) => {
    const button = AllButton.find(
      (item) => String(item.id) === String(buttonId),
    );

    if (!button) return null;

    return (
      <LazyLoadImage
        src={`${URL_HOST}${button.img_button}`}
        className="w-full"
        alt={alt}
      />
    );
  };

  return (
    <div className="">
      {loadingOwner ? (
        <Skeleton
          paragraph={{ rows: 20, width: [200, 500] }}
          loading={loadingOwner}
        ></Skeleton>
      ) : (
        <div>
          <div className="w-full">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="col-span-2 min-w-0" style={{ padding: 4 }}>
                {/* images */}
                <section>
                  <h2 style={sectionTitle}>{t("image")}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1fr_1.6fr_1.6fr] gap-3">
                    <ImageTile
                      label={t("img_icon")}
                      hint={
                        <>
                          {t("recommend")} <span className="num">512x512</span>
                        </>
                      }
                      preview={imagePreviewIcon}
                      square
                      inputName="icongame"
                      onUpload={handleUploadImageIcon}
                      onDelete={handleDelIcon}
                      uploadText={t("upload_image")}
                      deleteLabel={`${t("delete")} ${t("img_icon")}`}
                    />
                    <ImageTile
                      label={t("img_logo")}
                      hint={
                        <>
                          {t("recommend")}{" "}
                          <span className="num">640x480, 1280x720</span>
                        </>
                      }
                      preview={imagePreviewLogo}
                      inputName="imagedriving"
                      onUpload={handleUploadImageLogo}
                      onDelete={handleDelLogo}
                      uploadText={t("upload_image")}
                      deleteLabel={`${t("delete")} ${t("img_logo")}`}
                    />
                    <ImageTile
                      label={t("img_firstcard")}
                      hint={
                        <>
                          {t("recommend")}{" "}
                          <span className="num">640x480, 1280x720</span>
                        </>
                      }
                      preview={imagePreviewFirstCard}
                      inputName="imagedriving"
                      onUpload={handleUploadImageFirstCard}
                      onDelete={handleDelFirstCard}
                      uploadText={t("upload_image")}
                      deleteLabel={`${t("delete")} ${t("img_firstcard")}`}
                    />
                  </div>
                </section>

                <div
                  className="grid grid-cols-1 lg:grid-cols-2 gap-x-6"
                  style={sectionGap}
                >
                  {/* header and description text */}
                  <section className="min-w-0">
                    <h2 style={sectionTitle}>{t("text")}</h2>
                    <label className="lb-field">
                      <span>{t("title_txt")}</span>
                      <Input.TextArea
                        name="header_txt"
                        rows={1}
                        value={header_txt}
                        onChange={(e) => setHeader_txt(e.target.value)}
                        placeholder={t("title_txt")}
                      />
                    </label>
                    <label className="lb-field" style={{ marginBottom: 0 }}>
                      <span>{t("content_txt")}</span>
                      <Input.TextArea
                        name="contant_txt"
                        rows={5}
                        value={contant_txt}
                        onChange={(e) => setContant_txt(e.target.value)}
                        placeholder={t("content_txt")}
                        style={{ resize: "none" }}
                      />
                    </label>
                  </section>

                  {/* theme, language and URLs */}
                  <section className="min-w-0 mt-5 lg:mt-0">
                    <h2 style={sectionTitle}>ธีม ภาษา และลิงก์</h2>
                    <div className="grid grid-cols-[auto_1fr] gap-3">
                      <div className="lb-field">
                        <span>{t("color_theme")}</span>
                        <label className="lb-field-box" style={colorBox}>
                          <input
                            type="color"
                            onChange={(e) => setThemeColor(e.target.value)}
                            name="favcolor"
                            value={themeColor}
                            aria-label={t("color_theme")}
                            style={colorSwatch}
                          />
                          <span className="num" style={colorValue}>
                            {themeColor}
                          </span>
                        </label>
                      </div>
                      <div className="lb-field min-w-0">
                        <span id="language-select-label">{t("language")}</span>
                        <LanguageSelect
                          aria-labelledby="language-select-label"
                          value={language}
                          onChange={(value) => setLanguage(value)}
                        />
                      </div>
                    </div>

                    <label className="lb-field">
                      <span>{t("login_url")}</span>
                      <UrlInput value={url_login} onChange={setUrl_login} placeholder="yourweb.com/login" />
                    </label>
                    <label className="lb-field" style={{ marginBottom: 0 }}>
                      <span>{t("register_url")}</span>
                      <UrlInput value={url_register} onChange={setUrl_register} placeholder="yourweb.com/register" />
                    </label>
                  </section>
                </div>

                {/* login & register BTN */}
                <section style={sectionGap}>
                  <h2 style={sectionTitle}>ปุ่มใน Flex</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
                    <div className="lb-field min-w-0">
                      <span id="login-button-select-label">
                        {t("login_txt")}
                      </span>
                      <ImageOptionSelect
                        aria-labelledby="login-button-select-label"
                        value={loginButtonId}
                        onChange={(value) => setLoginButtonId(value)}
                        items={AllButton}
                        src={(item) => `${URL_HOST}${item.img_button}`}
                        alt={() => "login"}
                      />
                    </div>

                    <div className="lb-field min-w-0">
                      <span id="register-button-select-label">
                        {t("register_txt")}
                      </span>
                      <ImageOptionSelect
                        aria-labelledby="register-button-select-label"
                        value={registerButtonId}
                        onChange={(value) => setRegisterButtonId(value)}
                        items={AllButton}
                        src={(item) => `${URL_HOST}${item.img_button}`}
                        alt={() => "register"}
                      />
                    </div>
                  </div>
                </section>

                <SaveBar
                  dirty={dirty}
                  saving={saving}
                  savedAt={savedAt}
                  error={msgErr1}
                  disabled={readOnly()}
                  onSave={UpdateUser}
                  labels={{
                    save: t("save"),
                    unsaved: t("sb_unsaved"),
                    clean: t("sb_clean"),
                    saving: t("sb_saving"),
                    saved: t("sb_saved"),
                    shortcut: t("sb_shortcut"),
                  }}
                />
              </div>

              <div className="col-span-1 ">
                <div>
                  <div
                    className="h-auto sticky top-0 flex flex-col overflow-hidden shadow-md"
                    style={{
                      backgroundImage: `url(${bg_line})`,
                      backgroundSize: "cover",
                      backgroundPosition: "ิbottom center",
                      backgroundRepeat: "no-repeat",
                      borderRadius: "2rem",
                    }}
                  >
                    {/* line header */}
                    <div className="sticky top-0 z-10 flex  w-full justify-between items-center rounded-t-xl bg-white p-2 lg:p-3 shadow-sm">
                      <div className="flex">
                        {imagePreviewIcon ? (
                          <MockAvatar
                            className="bg-white ring-2 ring-white/70 scale-75 lg:scale-100 object-cover aspect-[1/1] object-center"
                            src={imagePreviewIcon}
                            alt="nice2"
                          />
                        ) : (
                          <MockAvatar
                            className="bg-white ring-2 ring-white/70 scale-75 lg:scale-100 "
                            alt="nice2"
                          />
                        )}

                        <div className="flex ml-1 lg:ml-4 my-auto text-black">
                          {name ? (
                            <h1 className="text-md font-bold">
                              {name}
                              <SparkleIcon fontSize="small" />
                            </h1>
                          ) : (
                            <p>NO NAME</p>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-center gap-2 scale-75 lg:scale-100">
                        <SearchIcon className="" />
                        <NotesIcon />
                        <MoreIcon />
                      </div>
                    </div>
                    {/* preview content */}
                    <div className="flex-1 min-h-0 overflow-y-auto p-3">
                      <div
                        className="w-3/4 md:w-full lg:w-3/4 rounded-lg shadow-md p-2 "
                        style={{ backgroundColor: themeColor }}
                      >
                        {/* logo+button */}
                        <div className=" flex justify-between gap-2">
                          <div className="w-2/6 flex ml-1 ">
                            {imagePreviewLogo ? (
                              <LazyLoadImage src={imagePreviewLogo} className="w-2/3 object-cover aspect-[16/9] object-center" />
                            ) : (
                              ""
                            )}
                          </div>
                          <div className="w-4/6 flex items-center gap-1">
                            <div className=" w-full">
                              {renderSelectedButton(loginButtonId, "login")}
                            </div>
                            <div className="w-full">
                              {renderSelectedButton(
                                registerButtonId,
                                "register",
                              )}
                            </div>
                          </div>
                        </div>
                        <LazyLoadImage src={camp_icon} alt="" className="" />
                      </div>
                      {/* game menu preview */}
                      <div
                        className="w-3/4 md:w-full lg:w-3/4 mt-4 rounded-xl shadow-md"
                        style={{ backgroundColor: themeColor }}
                      >
                        <div className="w-full ">
                          {imagePreviewFirstCard ? (
                            <LazyLoadImage
                              src={imagePreviewFirstCard}
                              className="w-full rounded-t-lg object-cover aspect-[16/9] object-center"
                            />
                          ) : (
                            <LazyLoadImage
                              src={emptyimg_16_9}
                              className="w-full rounded-t-lg object-cover aspect-[16/9] object-center"
                            />
                          )}
                          <div
                            className="w-full text-center text-white rounded-xl"
                            style={{ backgroundColor: themeColor }}
                          >
                            <div>
                              {header_txt ? (
                                <h className=" font-bold text-md lg:text-lg">
                                  {header_txt}
                                </h>
                              ) : (
                                <h>{name}</h>
                              )}
                            </div>
                            <LazyLoadImage src={slideIMG} alt="" />
                            <div>
                              {contant_txt ? (
                                <textarea
                                  rows={5}
                                  className="px-2 lg:px-5 pb-4 w-full text-center lg:text-md border-0 border-transparent bg-transparent text-[10px] lg:text-base"
                                  value={contant_txt}
                                  disabled
                                ></textarea>
                              ) : (
                                <p>AUTO AI BONUS TIME </p>
                              )}
                            </div>
                            {/* selected_button */}
                            <div className="w-full flex p-2">
                              <div className="w-1/2">
                                {renderSelectedButton(
                                  loginButtonId,
                                  "login button preview",
                                )}
                              </div>
                              <div className="w-1/2">
                                {renderSelectedButton(
                                  registerButtonId,
                                  "register button preview",
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* game menu preview */}
                      <div
                        className="w-3/4 md:w-full lg:w-3/4 mt-4 rounded-xl shadow-md overflow-hidden"
                        style={{ backgroundColor: "#5f10a8" }}
                      >
                          <LazyLoadImage
                            src={game_card}
                            className="w-full"
                            style={{ aspectRatio: "16/9", objectFit: "cover" }}
                          />
                        <div
                          className="px-5 pt-4 pb-2"
                          style={{ backgroundColor: "#5f10a8" }}
                        >
                          <div className="flex gap-3 items-center mb-1 lg:mb-3">
                            <div
                              className="rounded-md overflow-hidden"
                              style={{ width: "20%" }}
                            >
                              <LazyLoadImage
                                src={icon_camp}
                                className="w-full object-cover"
                              />
                            </div>
                            <div className="flex flex-col justify-center">
                              <p className="text-white text-xs">
                                {language === "TH" ? "อัตราชนะเกม" : language === "MM" ? "ဂိမ်း၏အနိုင်ရနှုန်း" : "Game win rate"}
                              </p>
                              <p className="text-white text-sm font-bold mt-1">
                                Treasures of aztec
                              </p>
                              <p className="text-[#d0d0d0] text-xs mt-0">
                                {language === "TH" ? "สถิติผู้เล่น" : language === "MM" ? "ကစားသမားစာရင်းဇယားများ" : "Player statistics"}
                              </p>
                            </div>
                          </div>

                          {/* Progress Bar */}
                          <div className="mb-3">
                            <div
                              className="h-5 rounded-full border-2 border-white overflow-hidden"
                              style={{ backgroundColor: "#e0e0e0" }}
                            >
                              <div
                                className="h-full rounded-full flex items-center justify-center"
                                style={{
                                  width: `85%`,
                                  background:
                                    "linear-gradient(90deg, #ff9500, #ffdd55)",
                                  position: "relative",
                                }}
                              >
                                <span className="text-sm font-bold text-black">
                                  85%
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Stats Row */}
                          <div className="grid grid-cols-3 mb-2">
                            <div className="flex flex-col gap-1">
                              <span className="text-xs text-[#dbdbdb]">
                              {language === "TH" ? "ชนะ" :language === "MM" ? "အနိုင်ရ" : "Win"}
                              </span>
                              <span className="text-sm font-bold text-white ">
                                85%
                              </span>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-xs text-[#dbdbdb] truncate">
                                {language === "TH" ? "ฟรีสปิน" : language === "MM" ? "အခမဲ့လှည့်ဖျား":"Free spin"}
                              </span>
                              <span className="text-sm font-bold text-white ">
                                90%
                              </span>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-xs text-[#dbdbdb]">
                                {language === "TH" ? "คูณ" : language === "MM" ? "အမြှောက်" : "Multiply"}
                              </span>
                              <span className="text-sm font-bold text-white ">
                                x20000
                              </span>
                            </div>
                          </div>

                          {/* Divider */}
                          <div
                            className="text-center text-[#c1c1c1] text-sm italic font-bold"
                            style={{ height: "15px", overflow: "hidden" }}
                          >
                            - - - - - - - - - - - - - - - - - - - - - - - - - - -
                          </div>

                          {/* Bottom Row: Banner + Icons */}
                          <div className="grid grid-cols-3 items-center mt-1">
                            <div >
                              <LazyLoadImage
                                src={icon_left}
                                className="object-contain w-24 "
                       
                              />
                            </div>
                            <div className="flex justify-center flex-1">
                              {imagePreviewIcon ? (
                                <MockAvatar
                                  className=" scale-75 lg:scale-100 "
                                  src={imagePreviewIcon}
                                  alt="nice2"
                                />
                              ) : (
                                <MockAvatar
                                  className="bg-white ring-2 ring-white/70 scale-75 lg:scale-100 "
                                  alt="nice2"
                                />
                              )}
                            </div>
                            <div className="flex justify-end flex-1">
                              <LazyLoadImage
                                src={icon_right}
                                className="w-10 h-10 lg:w-14 lg:h-14 object-contain"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    {/* footer preview */}
                    <div className="sticky bottom-0 z-10 flex p-3  w-full items-center rounded-b-xl bg-white ">
                      <div className="flex">
                        <KeyboardHideIcon />
                      </div>
                      <div className="flex text-center mx-auto">
                        SUPERA AUTO AI
                        <CaretUpIcon />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
