import React, { useCallback, useEffect, useState } from "react";
import { Button, Input } from "antd";
import { EyeInvisibleOutlined, EyeOutlined, LockOutlined, SaveOutlined, SmileOutlined, UserOutlined } from "@ant-design/icons";
import OpenNotification from "../Toast/OpenNotification";
import { useCopy } from "./copy";
import LoadFail from "./LoadFail";
import { PageSkeleton } from "./Skeleton";
import useSave, { saveProblem } from "./useSave";

const MIN = 8;
const icon = { color: "var(--ink-400)", marginRight: 4 };

/**
 * Username and password, for the operator and for a customer. The server checks the current password.
 *   load()        -> { username, name? }
 *   onSave(form)  -> { name, username, currentPassword, newPassword }; a refusal carries a code
 *   onDone()      signs out, after the "saved" message has been seen
 *   ownName       the name and username can change too; a new password is then optional
 */
export default function AccountForm({ load, onSave, onDone, ownName = false, disabled = false }) {
  const { c } = useCopy();
  const [form, setForm] = useState(null);
  const [failed, setFailed] = useState(false);
  const [errors, setErrors] = useState({});
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(false);
  const [saving, save] = useSave();

  const fetchIt = useCallback(async () => {
    try {
      const { username, name } = await load();
      setForm({ name: name || "", username: username || "", old: "", next: "", again: "" });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [load]);
  useEffect(() => {
    fetchIt();
  }, [fetchIt]);

  if (failed) return <LoadFail title={c("ac_load_fail")} onRetry={fetchIt} />;
  if (!form) return <PageSkeleton />;

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setErrors({ ...errors, [key]: null, all: null });
  };
  const problems = () => {
    const bad = {};
    if (ownName && !form.username.trim()) bad.username = c("ac_need_username");
    if (!form.old) bad.old = c("ac_need_old");
    if ((form.next || !ownName) && form.next.length < MIN) bad.next = c("ac_short", { n: MIN });
    else if (form.next !== form.again) bad.again = c("ac_differ");
    return bad;
  };
  const submit = (e) => {
    e.preventDefault();
    const bad = problems();
    setErrors(bad);
    if (Object.keys(bad).length) return;
    save(async () => {
      try {
        await onSave({ name: form.name, username: form.username.trim(), currentPassword: form.old, newPassword: form.next });
      } catch (err) {
        const said = {
          WRONG_PASSWORD: { old: c("ac_wrong") },
          PASSWORD_TOO_SHORT: { next: c("ac_short", { n: MIN }) },
          USERNAME_TAKEN: { username: c("ac_taken") },
        }[err?.response?.data?.code];
        setErrors(said || { all: saveProblem(c, err) });
        return;
      }
      setDone(true);
      OpenNotification({ message: c("ac_done"), type: 1 });
      setTimeout(onDone, 1600);
    });
  };

  const field = (key, label, props, hint) => (
    <label className="lb-field">
      <span>{label}</span>
      <Input value={form[key]} onChange={set(key)} status={errors[key] ? "error" : ""} aria-invalid={!!errors[key]} disabled={disabled} {...props} />
      {errors[key] ? (
        <small className="lb-field-err" role="alert">
          {errors[key]}
        </small>
      ) : (
        hint && <small className="lb-hint">{hint}</small>
      )}
    </label>
  );
  const secret = { type: shown ? "text" : "password", prefix: <LockOutlined style={icon} /> };

  return (
    <form className="lb-account" onSubmit={submit} noValidate>
      <section>
        <h2>{c("ac_account")}</h2>
        {ownName && field("name", c("ac_name"), { autoComplete: "name", prefix: <SmileOutlined style={icon} /> })}
        {field("username", c("username"), { autoComplete: "username", prefix: <UserOutlined style={icon} />, disabled: disabled || !ownName })}
      </section>
      <section>
        <h2>{c("ac_password")}</h2>
        {field("old", c("ac_old"), { ...secret, autoComplete: "current-password" }, ownName && c("ac_old_hint"))}
        {field("next", c("ac_new"), { ...secret, autoComplete: "new-password" }, c(ownName ? "ac_new_optional" : "ac_short", { n: MIN }))}
        {field("again", c("ac_again"), { ...secret, autoComplete: "new-password" })}
      </section>
      {errors.all && (
        <div className="lb-auth-error" role="alert">
          {errors.all}
        </div>
      )}
      <div className="lb-account-foot">
        <Button type="text" icon={shown ? <EyeInvisibleOutlined /> : <EyeOutlined />} aria-pressed={shown} onClick={() => setShown(!shown)}>
          {c(shown ? "hide_password" : "show_password")}
        </Button>
        <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving || done} disabled={disabled}>
          {c("save")}
        </Button>
      </div>
    </form>
  );
}
