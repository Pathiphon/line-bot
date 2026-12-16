import React, { Suspense, lazy } from "react";
import { Route, Routes, useLocation, Navigate } from "react-router-dom";
import { PageSkeleton } from "../../../ui/Skeleton";
import {
  TeamOutlined,
  CrownOutlined,
  HistoryOutlined,
  SettingOutlined,
  ApiOutlined,
  AppstoreOutlined,
  BorderOuterOutlined,
  SafetyOutlined,
  IdcardOutlined,
} from "@ant-design/icons";
import AppShell from "../../../ui/AppShell";
import { useCopy } from "../../../ui/copy";
import { logout } from "../../../services/auth.service";

import { BRAND } from "../../front/siteConfig";
import Customers from "./Customers";
import PlansPage from "./PlansPage";
import HistoryPage from "./HistoryPage";
import RenewalSettings from "./RenewalSettings";
// The image cropper is only used after sign-in, so it lives in this chunk, not on the login screen.
import { ImageFitHost } from "../../../ui/ImageFit";
const Provider = lazy(() => import("../Provider/Provider"));
const Game = lazy(() => import("../Provider/Game/Game"));
const ButtonSetting = lazy(() => import("../Buttton_Setting/ButtonSetting"));
const Line_Token = lazy(() => import("../Line_Token/Line_Token"));
const CardTemplates = lazy(() => import("../CardTemplate/CardTemplates"));
const CardTemplateEdit = lazy(() => import("../CardTemplate/CardTemplateEdit"));
const Account = lazy(() => import("../Account/Account"));

// Feature screens load on demand; the shell stays on screen while a screen is fetched.
const PageLoading = () => <PageSkeleton />;
const Legacy = ({ children }) => (
  <div className="lb-panel lb-legacy">
    <Suspense fallback={<PageLoading />}>{children}</Suspense>
  </div>
);

// Screens built from panels of their own sit straight on the page ground.
const Bare = ({ children }) => <Suspense fallback={<PageLoading />}>{children}</Suspense>;

export default function AdminApp() {
  const { c } = useCopy();
  const { pathname } = useLocation();

  const nav = [
    {
      items: [
        { to: "/admin", end: true, label: c("nav_customers"), icon: <TeamOutlined /> },
        { to: "/admin/plans", label: c("nav_plans"), icon: <CrownOutlined /> },
        { to: "/admin/history", label: c("nav_history"), icon: <HistoryOutlined /> },
        { to: "/admin/renewal-settings", label: c("nav_renew_settings"), icon: <SettingOutlined /> },
      ],
    },
    {
      label: c("nav_group_catalog"),
      items: [
        { to: "/admin/line_token", label: c("nav_tokens"), icon: <ApiOutlined /> },
        { to: "/admin/provider", label: c("nav_providers"), icon: <AppstoreOutlined /> },
        { to: "/admin/button_setting", label: c("nav_buttons"), icon: <BorderOuterOutlined /> },
        { to: "/admin/card_templates", label: c("nav_card_templates"), icon: <IdcardOutlined /> },
      ],
    },
    {
      label: c("nav_group_system"),
      items: [{ to: "/admin/account", label: c("nav_admins"), icon: <SafetyOutlined /> }],
    },
  ];

  const titles = [
    ["/admin/plans", c("plans_title")],
    ["/admin/history", c("history_page_title")],
    ["/admin/renewal-settings", c("settings_title")],
    ["/admin/line_token", c("nav_tokens")],
    ["/admin/provider", c("nav_providers")],
    ["/admin/button_setting", c("nav_buttons")],
    ["/admin/card_templates/new", c("nav_card_template_new")],
    ["/admin/card_templates/edit", c("nav_card_template_edit")],
    ["/admin/card_templates", c("nav_card_templates")],
    ["/admin/account", c("nav_admins")],
  ];
  const title = (titles.find(([p]) => pathname.startsWith(p)) || [null, c("customers_title")])[1];

  return (
    <>
    <ImageFitHost />
    <AppShell
      brand={{ name: "LINE Bot", sub: c("brand_admin_sub"), title: "LINE Bot Admin", logo: BRAND.logo, plain: true }}
      nav={nav}
      title={title}
      onLogout={logout}
    >
      <Routes>
        <Route path="/" element={<Customers />} />
        <Route path="/plans" element={<PlansPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/renewal-settings" element={<RenewalSettings />} />
        <Route path="/subscription" element={<Navigate to="/admin/history" replace />} />
        <Route path="/line_token" element={<Legacy><Line_Token /></Legacy>} />
        <Route path="/provider" element={<Legacy><Provider /></Legacy>} />
        <Route path="/provider/:providerId" element={<Legacy><Game /></Legacy>} />
        <Route path="/button_setting" element={<Legacy><ButtonSetting /></Legacy>} />
        <Route path="/card_templates" element={<Bare><CardTemplates /></Bare>} />
        <Route path="/card_templates/new" element={<Bare><CardTemplateEdit key="new" /></Bare>} />
        <Route path="/card_templates/edit/:id" element={<Bare><CardTemplateEdit key="edit" /></Bare>} />
        <Route path="/account" element={<Legacy><Account /></Legacy>} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AppShell>
    </>
  );
}
