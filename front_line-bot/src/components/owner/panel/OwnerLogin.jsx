import React from "react";
import Cookies from "js-cookie";
import api from "../../../config/api";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import AuthScreen from "../../../ui/AuthScreen";
import { useCopy } from "../../../ui/copy";

const fail = (code) => Object.assign(new Error(code), { code });

export default function OwnerLogin() {
  const { c } = useCopy();

  const submit = async (username, password) => {
    let res;
    try {
      res = await api.post("/api/owner/OwnerLogin", { username, password });
    } catch (err) {
      if (!err.response) throw fail("network");
      if (err.response.status === 403) throw fail("disabled");
      throw fail("failed");
    }
    if (!res.data?.token) throw fail("failed");
    localStorage.setItem(TOKEN_KEY_OWNER, JSON.stringify(res.data.id));
    Cookies.set(
      TOKEN_KEY_OWNER,
      JSON.stringify({
        token: res.data.token,
        apiKey: res.data.api_key,
        id: res.data.id,
        subscription_status: res.data.subscription_status,
      }),
      { expires: 1 }
    );
    window.location.href = "/login";
  };

  return (
    <AuthScreen
      title={c("login_owner_title")}
      sub={c("login_owner_sub")}
      onSubmit={submit}
    />
  );
}
