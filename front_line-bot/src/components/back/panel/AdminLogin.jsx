import React from "react";
import { signin } from "../../../services/auth.service";
import AuthScreen from "../../../ui/AuthScreen";
import { useCopy } from "../../../ui/copy";

const fail = (code) => Object.assign(new Error(code), { code });

export default function AdminLogin() {
  const { c } = useCopy();

  const submit = async (username, password) => {
    try {
      const data = await signin(username, password);
      if (!data?.accessToken) throw fail("failed");
    } catch (err) {
      if (err.code) throw err;
      if (!err.response) throw fail("network");
      throw fail("failed");
    }
    window.location.href = "/admin";
  };

  return (
    <AuthScreen
      title={c("login_admin_title")}
      sub={c("login_admin_sub")}
      onSubmit={submit}
    />
  );
}
