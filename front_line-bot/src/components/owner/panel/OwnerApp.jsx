import React, { Suspense, lazy } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { Button } from "antd";
import { PageSkeleton, ShellSkeleton } from "../../../ui/Skeleton";
import Cookies from "js-cookie";
import {
  BarChartOutlined,
  BgColorsOutlined,
  ClockCircleOutlined,
  GiftOutlined,
  FontSizeOutlined,
  MessageOutlined,
  CrownOutlined,
  UserOutlined,
  SafetyOutlined,
} from "@ant-design/icons";

import AppShell, { Notice } from "../../../ui/AppShell";
// The image cropper is only used after sign-in, so it lives in this chunk, not on the login screen.
import { ImageFitHost } from "../../../ui/ImageFit";
import Scorebug from "../../../ui/Scorebug";
import { useCopy } from "../../../ui/copy";
import { BRAND } from "../../front/siteConfig";
import configapi from "../../../config/configapi";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import { actingAs, leaveActAs } from "../../../config/owner/actAs";
import { OwnerStatusContext, useOwnerStatusLoader } from "./useOwnerStatus";
import Overview from "./Overview";
import LockedFeature from "./LockedFeature";

const PlanPage = lazy(() => import("./PlanPage"));
const HomeOwner = lazy(() => import("../Home/HomeOwner"));
const Game = lazy(() => import("../Game/Game"));
const GameDetail = lazy(() => import("../Game/Game_Detail"));
const Promotion = lazy(() => import("../Promotion/Promotion"));
const Keyword = lazy(() => import("../Keyword/Keyword"));
const KeywordEdit = lazy(() => import("../Keyword/KeywordEdit"));
const Broadcast = lazy(() => import("../Broadcast/Broadcast"));
const CreateBroadcast = lazy(() => import("../Broadcast/Create_Broadcast"));
const Account = lazy(() => import("../Account/Account"));

const logout = () => {
  if (actingAs()) return leaveActAs();
  localStorage.removeItem(TOKEN_KEY_OWNER);
  Cookies.remove(TOKEN_KEY_OWNER);
  window.location.href = "/login";
};

// Existing feature screens keep their own layout; they sit on one white surface inside the shell.
// Feature screens load on demand; the shell stays on screen while a screen is fetched.
const PageLoading = () => <PageSkeleton />;
const Legacy = ({ children }) => (
  <div className="lb-panel lb-legacy">
    <Suspense fallback={<PageLoading />}>{children}</Suspense>
  </div>
);

// Screens built from panels of their own (providers, the broadcast list and composer) sit straight on the page ground.
const Bare = ({ children }) => <Suspense fallback={<PageLoading />}>{children}</Suspense>;

export default function OwnerApp() {
  const { c } = useCopy();
  const { pathname } = useLocation();
  const loader = useOwnerStatusLoader();
  const { status, error, reload } = loader;

  if (!status && !error) return <ShellSkeleton />;
  if (!status) {
    return (
      <div className="lb-app" style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div className="lb-empty">
          <p>{c("login_network")}</p>
          <Button onClick={reload}>{c("retry")}</Button>
        </div>
      </div>
    );
  }

  const f = status.features || {};
  const nav = [
    { items: [{ to: "/login", end: true, label: c("nav_overview"), icon: <BarChartOutlined /> }] },
    {
      label: c("nav_group_bot"),
      items: [
        { to: "/login/setting", label: c("nav_flex"), icon: <BgColorsOutlined /> },
        { to: "/login/game_setting", label: c("nav_games"), icon: <ClockCircleOutlined /> },
        { to: "/login/promotion", label: c("nav_promotions"), icon: <GiftOutlined />, lock: !f.promotion },
        { to: "/login/keyword", label: c("nav_keywords"), icon: <FontSizeOutlined />, lock: !f.keyword },
        { to: "/login/broadcast", label: c("nav_broadcast"), icon: <MessageOutlined />, lock: !f.broadcast },
      ],
    },
    {
      label: c("nav_group_account"),
      items: [
        { to: "/login/plan", label: c("nav_plan"), icon: <CrownOutlined /> },
        { to: "/login/account", label: c("nav_login"), icon: <UserOutlined /> },
      ],
    },
  ];

  const titles = [
    ["/login/setting", c("nav_flex")],
    ["/login/game_setting", c("nav_games")],
    ["/login/promotion", c("nav_promotions")],
    ["/login/keyword/new", c("nav_keyword_new")],
    ["/login/keyword/edit", c("nav_keyword_edit")],
    ["/login/keyword", c("nav_keywords")],
    ["/login/broadcast/create", c("nav_broadcast_create")],
    ["/login/broadcast/edit", c("nav_broadcast_edit")],
    ["/login/broadcast", c("nav_broadcast")],
    ["/login/plan", c("nav_plan")],
    ["/login/pricing", c("nav_plan")],
    ["/login/account", c("nav_login")],
  ];
  const title = (titles.find(([p]) => pathname.startsWith(p)) || [null, c("nav_overview")])[1];

  // The plan page opens with the same news and the way to renew, so it carries no strip about it.
  const onPlan = /^\/login\/(plan|pricing)/.test(pathname);

  // Days running low are said by the amber clock in the top bar on every screen, so only a plan that
  // has already ended gets a strip.
  let notice = null;
  if (status.expired && !onPlan) {
    notice = (
      <Notice tone="red" action={<Link to="/login/plan">{c("expired_cta")}</Link>}>
        {c("expired_banner")}
      </Notice>
    );
  }

  // A full limit blocks adding more; say which one, once, under the bar. The plan page says it itself.
  const full = (status.usage || []).find((u) => u.limit > 0 && u.used >= u.limit);
  if (!status.expired && full && !onPlan) {
    notice = (
      <Notice tone="amber" action={<Link to="/login/plan">{c("see_plan")}</Link>}>
        {c("limit_full_notice", { feature: c(`lim_${full.key === "gameTime" ? "game_time" : full.key}`), used: full.used, limit: full.limit })}
      </Notice>
    );
  }

  // The operator inside this customer's panel: said on every screen, with the way out.
  const acting = actingAs();
  const actStrip = acting && (
    <div className="lb-actas" role="status">
      <SafetyOutlined aria-hidden="true" />
      <span>
        {c("actas_banner", { name: acting.name || status.owner?.name || "" })}
        <span className="lb-actas-more"> {c("actas_banner_more")}</span>
      </span>
      <button type="button" onClick={leaveActAs}>
        {c("actas_leave")}
      </button>
    </div>
  );

  const gate = (feature, el, Wrap = Legacy) => (f[feature] ? <Wrap>{el}</Wrap> : <LockedFeature planName={status.plan_name} />);
  const owner = status.owner || {};

  return (
    <OwnerStatusContext.Provider value={loader}>
      <ImageFitHost />
      <AppShell
        brand={{
          name: owner.name || "LINE Bot",
          sub: acting ? c("actas_sub") : "LINE Bot",
          title: owner.name,
          logo: owner.img_icon ? `${configapi.API_SERVER}${owner.img_icon}` : BRAND.logo,
          plain: !owner.img_icon,
        }}
        nav={nav}
        title={title}
        notice={
          <>
            {actStrip}
            {notice}
          </>
        }
        onLogout={logout}
        barRight={
          <Link to="/login/plan" aria-label={c("nav_plan")} style={{ display: "flex", minWidth: 0 }}>
            <Scorebug
              size="chip"
              planCode={status.plan_code}
              planName={status.plan_name}
              daysLeft={status.days_left}
              expired={status.expired}
              usage={status.usage.filter((u) => u.limit > 0)}
            />
          </Link>
        }
      >
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/plan" element={<Bare><PlanPage /></Bare>} />
          <Route path="/pricing" element={<Bare><PlanPage /></Bare>} />
          <Route path="/setting" element={<Legacy><HomeOwner /></Legacy>} />
          <Route path="/game_setting" element={<Bare><Game /></Bare>} />
          <Route path="/game_setting/:providerSettingId" element={<Bare><GameDetail /></Bare>} />
          <Route path="/promotion" element={gate("promotion", <Promotion />, Bare)} />
          <Route path="/keyword" element={gate("keyword", <Keyword />, Bare)} />
          <Route path="/keyword/new" element={gate("keyword", <KeywordEdit key="new" />, Bare)} />
          <Route path="/keyword/edit/:id" element={gate("keyword", <KeywordEdit key="edit" />, Bare)} />
          <Route path="/broadcast" element={gate("broadcast", <Broadcast />, Bare)} />
          <Route path="/broadcast/create" element={gate("broadcast", <CreateBroadcast />, Bare)} />
          <Route path="/broadcast/edit/:id" element={gate("broadcast", <CreateBroadcast key="edit" />, Bare)} />
          <Route path="/broadcast/:tabstatus" element={gate("broadcast", <Broadcast />, Bare)} />
          <Route path="/account" element={<Legacy><Account /></Legacy>} />
          <Route path="*" element={<Overview />} />
        </Routes>
      </AppShell>
    </OwnerStatusContext.Provider>
  );
}
