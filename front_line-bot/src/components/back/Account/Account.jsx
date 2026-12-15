import React, { useEffect, useState } from "react";
import API_URL from "../../../config/api";


import { getCurrentUser,logout } from "../../../services/auth.service";

import { Button, Input } from "antd";
import {
  EyeInvisibleOutlined,
  EyeOutlined,
  LockOutlined,
  SaveOutlined,
  SmileOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";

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
  const {t} = useTranslation();
  const [token] = useState(getCurrentUser());
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [insertpass, setInsertpass] = useState("");
  const [password, setPassword] = useState("");
  const [newpass, setNewpass] = useState("");
  const [confirmnewpass, setConfirmnewpass] = useState("");
  const [msgErr1, setMsgErr1] = useState("");
  const [msgErr2, setMsgErr2] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const handleClickShowPassword = () => setShowPassword(!showPassword);
  // Keep focus in the field; the click alone toggles visibility.
  const handleMouseDownPassword = (e) => e.preventDefault();

  useEffect(() => {
    if (token) {
      get_admin();
    }
  }, []);

  const get_admin = async () => {
    await API_URL.get(`api/admin/oneAdmin/${token.id}`)
      .then((res) => {
        const admin = res.data.user;
        if (admin !== null) {
          setName(admin.name);
          setUsername(admin.username);
          setPassword(admin.password);
        }
      })
      .catch((err) => {
        console.log(err);
      });
  };

  const UpdateUser = async (e) => {
    e.preventDefault();
    if(username.length===0){
        setMsgErr2(`${t("please_enter")} username`);
      return;
    }
    if (password !== insertpass) {
      setMsgErr1(`${t("old_password_incorrect")}`);
      return;
    }
    setMsgErr1("");
    if (newpass.length<8) {
      setMsgErr2(`${t("please_enter_password_8_character")}`);
      return;
    }

    setMsgErr2("");

    if (newpass !== confirmnewpass) {
      setMsgErr2(`${t("new_password_do_not_match")}`);
      return;
    }

    setMsgErr2("");
    e.preventDefault();
    await API_URL.put(`api/admin/updateAdmin/${token.id}`, {
      name: name === "" ? "" : name,
      username: username,
      password: newpass.length!==0?newpass:password,
    })
      .then((res) => {
        alert(`${t("account_information_success_edit_loginAgain")}`);
        handleLogout();
        return res.data;
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  const handleLogout = () => {
    window.location.reload();
    logout();
  };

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
          <h2 style={sectionTitle}>{t("menu_account")}</h2>
          <label className="lb-field">
            <span>{t("name")}</span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              placeholder={t("name")}
              prefix={<SmileOutlined style={prefixIcon} />}
            />
          </label>
          <label className="lb-field" style={{ marginBottom: 0 }}>
            <span>Username *</span>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
              placeholder="Username"
              prefix={<UserOutlined style={prefixIcon} />}
              required
            />
          </label>
        </section>

        <section style={sectionGap}>
          <h2 style={sectionTitle}>{t("change_password")}</h2>
          <label className="lb-field">
            <span>{t("old_password")}</span>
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
            <span>{t("new_password")}</span>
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
            <span>{t("confirm_new_password")}</span>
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
          >
            {t("save")}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default Account;
