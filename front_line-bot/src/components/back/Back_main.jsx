import React, { Suspense, lazy, useState } from "react";
import { ConfigProvider } from "antd";
import { I18nextProvider } from "react-i18next";
import Cookies from "js-cookie";
import { TOKEN_KEY } from "../../config/token_key";
import i18nAdmin from "./Language/i81n";
import usePanelLocale from "../../ui/panelLocale";
import panelTheme from "../../ui/theme";
import useLbWorld from "../../ui/useLbWorld";
import { ShellSkeleton } from "../../ui/Skeleton";
import AdminLogin from "./panel/AdminLogin";
import "./back_style.css";

// The signed-in panel is fetched after login, so the login screen stays light.
const AdminApp = lazy(() => import("./panel/AdminApp"));

const hasSession = () => !!localStorage.getItem(TOKEN_KEY) && !!Cookies.get(TOKEN_KEY);

export default function Back_main() {
  useLbWorld();
  const locale = usePanelLocale(i18nAdmin);
  const [signedIn] = useState(hasSession);
  return (
    <I18nextProvider i18n={i18nAdmin}>
      <ConfigProvider locale={locale} theme={panelTheme}>
        <Suspense fallback={signedIn ? <ShellSkeleton /> : null}>{signedIn ? <AdminApp /> : <AdminLogin />}</Suspense>
      </ConfigProvider>
    </I18nextProvider>
  );
}
