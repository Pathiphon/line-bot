import React, { useEffect, useState } from "react";
import { Button, Input } from "antd";
import {
  EyeInvisibleOutlined,
  EyeOutlined,
  LockOutlined,
  SaveOutlined,
  UserOutlined,
} from "@ant-design/icons";
import Cookies from "js-cookie";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import apiauth from "../../../config/owner/apiauth";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";
import { readOnly } from "../../../ui/PageToolbar";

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
const formFoot = {
  display: "flex",
  justifyContent: "flex-end",
  gap: 8,
  marginTop: 4,
  paddingTop: 16,
  borderTop: "1px solid var(--line-soft)",
};
const prefixIcon = { color: "var(--ink-400)", marginRight: 4 };

function Account() {
    const { t } = useTranslation();
  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [insertpass, setInsertpass] = useState("");
  const [newpass, setNewpass] = useState("");
  const [confirmnewpass, setConfirmnewpass] = useState("");
  const [msgErr1, setMsgErr1] = useState("");
  const [msgErr2, setMsgErr2] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const handleClickShowPassword = () => setShowPassword(!showPassword);
  // Keep focus in the field; the click alone toggles visibility.
  const handleMouseDownPassword = (e) => e.preventDefault();

  useEffect(() => {
    get_admin();
  }, []);
  const get_admin = async () => {
    await apiauth.get(`api/owner/getOneOwnerLoginData/${ownerId}`)
      .then((res) => {
        const admin = res.data.user;        
        if (admin !== null) {
     
          setUsername(admin.username);
        }
      })
      .catch((err) => {
         OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  const UpdateUser = async (e) => {
    e.preventDefault();

    // The current password is checked by the server.
    if (!insertpass) {
      setMsgErr1(`${t("pre_pass_enter_incorrectly")}`);
      return;
    }
    setMsgErr1("");
    if (newpass !== confirmnewpass) {
      setMsgErr2(`${t("new_pass_doesn_match")}`);
      return;
    }
    if (newpass.length < 8) {
      setMsgErr2(`${t("enter_more_than_8_char")}`);
      return;
    }

    setMsgErr2("");
    e.preventDefault();
    await apiauth.put(`api/owner/updateOwnerUsernameAndPassword/${ownerId}`, {
      currentPassword: insertpass,
      newPassword: newpass,
    })
      .then((res) => {
        alert(`${t("pass_change_success")}`);
        handleLogout();
        return res.data;
      })
      .catch((err) => {
        const code = err?.response?.data?.code;
        if (code === "WRONG_PASSWORD") setMsgErr1(`${t("pre_pass_enter_incorrectly")}`);
        else if (code === "PASSWORD_TOO_SHORT") setMsgErr2(`${t("enter_more_than_8_char")}`);
        else OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

    const handleLogout = () => {
      localStorage.removeItem(TOKEN_KEY_OWNER);
      Cookies.remove(TOKEN_KEY_OWNER)
      // Cookies.remove(`${TOKEN_KEY_OWNER}_APIKEY`)
      window.location.reload();
    }

  const eyeButton = (
    <Button
      type="text"
      size="small"
      aria-label="toggle password visibility"
      icon={showPassword ? <EyeOutlined /> : <EyeInvisibleOutlined />}
      onClick={handleClickShowPassword}
      onMouseDown={handleMouseDownPassword}
      style={{ width: 24, height: 24, minWidth: 24, padding: 0 }}
    />
  );

  return (
    <div style={{ padding: 4 }}>
      <form style={{ maxWidth: 560 }}>
        <section>
          <h2 style={sectionTitle}>{t("accountsetting")}</h2>
          <label className="lb-field" style={{ marginBottom: 0 }}>
            <span>Username</span>
            <Input
              value={username}
              autoComplete="off"
              placeholder="Username"
              disabled
              prefix={<UserOutlined style={prefixIcon} />}
            />
          </label>
        </section>

        <section style={sectionGap}>
          <h2 style={sectionTitle}>{t("change_pass")}</h2>
          <label className="lb-field">
            <span>{t("old_pass")}</span>
            <Input
              name="password"
              autoComplete="off"
              value={insertpass}
              type={showPassword ? "text" : "password"}
              onChange={(e) => setInsertpass(e.target.value)}
              prefix={<LockOutlined style={prefixIcon} />}
              suffix={eyeButton}
            />
          </label>
          {msgErr1 ? (
            <div className="lb-auth-error" role="alert">
              {msgErr1}
            </div>
          ) : (
            <></>
          )}
          <label className="lb-field">
            <span>{t("new_pass")}</span>
            <Input
              name="password"
              autoComplete="off"
              value={newpass}
              type={showPassword ? "text" : "password"}
              onChange={(e) => setNewpass(e.target.value)}
              prefix={<LockOutlined style={prefixIcon} />}
              suffix={eyeButton}
            />
          </label>
          <label className="lb-field">
            <span>{t("con_new_pass")}</span>
            <Input
              name="password"
              autoComplete="off"
              value={confirmnewpass}
              type={showPassword ? "text" : "password"}
              onChange={(e) => setConfirmnewpass(e.target.value)}
              prefix={<LockOutlined style={prefixIcon} />}
              suffix={eyeButton}
            />
          </label>
          {msgErr2 ? (
            <div className="lb-auth-error" role="alert">
              {msgErr2}
            </div>
          ) : (
            <></>
          )}
        </section>

        <div style={formFoot}>
          <Button
            type="primary"
            htmlType="submit"
            icon={<SaveOutlined />}
            onClick={UpdateUser}
            disabled={readOnly()}
          >
            {t("save")}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default Account;
