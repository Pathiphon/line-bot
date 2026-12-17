import React, { Suspense, lazy, useState } from "react";
import { ConfigProvider } from "antd";
import { I18nextProvider } from "react-i18next";
import Cookies from "js-cookie";
import { TOKEN_KEY_OWNER } from "../../config/token_key";
import i18nOwner from "./Language/i81n";
import usePanelLocale from "../../ui/panelLocale";
import panelTheme from "../../ui/theme";
import useLbWorld from "../../ui/useLbWorld";
import { ShellSkeleton } from "../../ui/Skeleton";
import OwnerLogin from "./panel/OwnerLogin";
import "./Owner_globlacss.css";

// The signed-in panel is fetched after login, so the login screen stays light.
const OwnerApp = lazy(() => import("./panel/OwnerApp"));

// A session needs both the stored id and the cookie that carries the token headers.
const hasSession = () => !!localStorage.getItem(TOKEN_KEY_OWNER) && !!Cookies.get(TOKEN_KEY_OWNER);

export default function Owner() {
  useLbWorld();
  const locale = usePanelLocale(i18nOwner);
  const [signedIn] = useState(hasSession);
  return (
    <I18nextProvider i18n={i18nOwner}>
      <ConfigProvider locale={locale} theme={panelTheme}>
        <Suspense fallback={signedIn ? <ShellSkeleton /> : null}>{signedIn ? <OwnerApp /> : <OwnerLogin />}</Suspense>
      </ConfigProvider>
    </I18nextProvider>
  );
}
