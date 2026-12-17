import React from "react";
import apiauth from "../../../config/apiauth";
import { getCurrentUser, logout } from "../../../services/auth.service";
import AccountForm from "../../../ui/AccountForm";

// /admin/account: the operator's own name, username and password.
const load = async () => (await apiauth.get(`api/admin/oneAdmin/${getCurrentUser().id}`)).data.user;
const save = (form) => apiauth.put(`api/admin/updateAdmin/${getCurrentUser().id}`, form);

export default function Account() {
  return <AccountForm ownName load={load} onSave={save} onDone={logout} />;
}
