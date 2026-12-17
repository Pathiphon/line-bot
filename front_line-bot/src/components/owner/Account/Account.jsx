import React from "react";
import Cookies from "js-cookie";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import apiauth from "../../../config/owner/apiauth";
import AccountForm from "../../../ui/AccountForm";
import { readOnly } from "../../../ui/PageToolbar";

// /login/account: the customer's username and password.
const load = async () => (await apiauth.get("api/owner/getOneOwnerLoginData/me")).data.user;
const save = ({ currentPassword, newPassword }) =>
  apiauth.put("api/owner/updateOwnerUsernameAndPassword/me", { currentPassword, newPassword });
const signOut = () => {
  localStorage.removeItem(TOKEN_KEY_OWNER);
  Cookies.remove(TOKEN_KEY_OWNER);
  window.location.reload();
};

export default function Account() {
  return <AccountForm load={load} onSave={save} onDone={signOut} disabled={readOnly()} />;
}
