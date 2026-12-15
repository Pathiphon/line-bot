import React, { useEffect, useState } from "react";
import { Button, Input } from "antd";
import { useCopy } from "./copy";
import { LangSwitch } from "./AppShell";
import { BRAND } from "../components/front/siteConfig";
import "./tokens.css";
import "./panel.css";

/**
 * Shared sign-in screen. onSubmit(username, password) resolves on success and
 * rejects with an Error whose .code is "failed" | "disabled" | "network".
 */
export default function AuthScreen({ title, sub, onSubmit }) {
  const { c } = useCopy();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = title;
  }, [title]);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError(c("login_required"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSubmit(username.trim(), password);
    } catch (err) {
      const code = err && err.code;
      setError(code === "disabled" ? c("login_disabled") : code === "network" ? c("login_network") : c("login_failed"));
      setBusy(false);
    }
  };

  return (
    <div className="lb-app lb-auth">
      <main className="lb-auth-col">
        <a className="lb-brand lb-auth-brand" href="/">
          <span className="lb-brand-mark is-plain" aria-hidden="true">
            <img src={BRAND.logo} alt="" />
          </span>
          <span className="lb-brand-name">LINE Bot</span>
        </a>
        <form className="lb-auth-form" onSubmit={submit} noValidate>
          <h2>{title}</h2>
          <p>{sub}</p>
          {error && (
            <div className="lb-auth-error" role="alert">
              {error}
            </div>
          )}
          <label className="lb-field">
            <span>{c("username")}</span>
            <Input
              size="large"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              status={error && !username.trim() ? "error" : ""}
            />
          </label>
          <label className="lb-field">
            <span>{c("password")}</span>
            <Input.Password
              size="large"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              status={error && !password ? "error" : ""}
            />
          </label>
          <Button type="primary" htmlType="submit" size="large" block loading={busy} style={{ marginTop: 8 }}>
            {busy ? c("signing_in") : c("sign_in")}
          </Button>
          <div className="lb-auth-foot">
            <span>© {new Date().getFullYear()}</span>
            <LangSwitch placement="up" />
          </div>
        </form>
      </main>
    </div>
  );
}
