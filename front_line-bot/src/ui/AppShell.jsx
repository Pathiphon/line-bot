import React, { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { MenuOutlined, LogoutOutlined, DownOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useCopy } from "./copy";
import Flag from "./Flag";
import ErrorBoundary from "./ErrorBoundary";
import "./tokens.css";
import "./panel.css";

const LANGS = [
  { lng: "th", flag: "TH", label: "ไทย" },
  { lng: "en", flag: "GB", label: "English" },
];

/**
 * Shared language dropdown (panels and the public home page): a pill showing the current
 * language with its round flag; the menu lists the other languages.
 * placement: "down" (default) or "up" for controls near the bottom of the screen.
 */
export function LangSwitch({ className = "", placement = "down" }) {
  const { i18n } = useTranslation();
  const current = (i18n.language || "th").startsWith("en") ? "en" : "th";
  const cur = LANGS.find((l) => l.lng === current);
  const others = LANGS.filter((l) => l.lng !== current);
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const menuId = useRef(`lb-ld-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    // focus the first option when the menu opens
    root.current?.querySelector("[role=menuitemradio]")?.focus();
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const choose = (lng) => {
    i18n.changeLanguage(lng);
    localStorage.setItem("i18nextLngAdmin", lng);
    setOpen(false);
    trigger.current?.focus();
  };
  const onKeyDown = (e) => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp") && e.target === trigger.current) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const items = [...root.current.querySelectorAll("[role=menuitemradio]")];
      const i = items.indexOf(document.activeElement);
      const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next]?.focus();
    }
  };

  return (
    <div className={`lb-ld is-${placement} ${open ? "is-open" : ""} ${className}`} ref={root} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="lb-ld-btn"
        ref={trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Language / ภาษา: ${cur.label}`}
        onClick={() => setOpen((v) => !v)}
      >
        <Flag code={cur.flag} round />
        <span className="lb-ld-name" lang={cur.lng}>{cur.label}</span>
        <DownOutlined className="lb-ld-chev" aria-hidden="true" />
      </button>
      {open && (
        <div className="lb-ld-menu" id={menuId} role="menu" aria-label="Language / ภาษา">
          {others.map((l) => (
            <button
              key={l.lng}
              type="button"
              role="menuitemradio"
              aria-checked="false"
              lang={l.lng}
              className="lb-ld-item"
              onClick={() => choose(l.lng)}
            >
              <Flag code={l.flag} round />
              <span>{l.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Navy rail + 64px top bar. Nav: [{ label?, items: [{ to, label, icon, end, lock }] }].
 */
export default function AppShell({ brand, nav, title, barRight, notice, onLogout, children, legacy = false }) {
  const { c } = useCopy();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const railRef = useRef(null);
  const burgerRef = useRef(null);
  const wasOpen = useRef(false);
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 1023px)").matches);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const on = (e) => setNarrow(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // The off-canvas rail is out of the tab order while closed; focus moves in on open and back on close.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    if (narrow && !open) rail.setAttribute("inert", "");
    else rail.removeAttribute("inert");
    if (narrow && open) rail.querySelector("a, button")?.focus();
    if (narrow && !open && wasOpen.current) burgerRef.current?.focus();
    wasOpen.current = open;
  }, [open, narrow]);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    document.title = title ? `${title} · ${brand.title || "LINE Bot"}` : brand.title || "LINE Bot";
  }, [title, brand.title]);

  return (
    <div className={`lb-app lb-shell ${open ? "is-open" : ""}`}>
      <aside className="lb-rail" aria-label="Main navigation" ref={railRef}>
        <div className="lb-brand">
          <div className={`lb-brand-mark${brand.plain ? " is-plain" : brand.logo ? " has-img" : ""}`} aria-hidden="true">
            {brand.logo ? <img src={brand.logo} alt="" /> : brand.initial || "LB"}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="lb-brand-name">{brand.name}</div>
            {brand.sub && <div className="lb-brand-sub">{brand.sub}</div>}
          </div>
        </div>
        <nav className="lb-nav">
          {nav.map((group, gi) => (
            <React.Fragment key={gi}>
              {group.label && <div className="lb-nav-group">{group.label}</div>}
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `lb-nav-item ${isActive ? "is-active" : ""}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.lock && <span className="lb-nav-lock">{c("locked_badge")}</span>}
                </NavLink>
              ))}
            </React.Fragment>
          ))}
        </nav>
        <div className="lb-rail-foot">
          <LangSwitch placement="up" />
          <button type="button" className="lb-nav-item" onClick={onLogout}>
            <LogoutOutlined />
            <span>{c("logout")}</span>
          </button>
        </div>
      </aside>
      <div className="lb-scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <div className="lb-main">
        <header className="lb-bar">
          <button
            type="button"
            className="lb-burger"
            ref={burgerRef}
            aria-label={open ? c("close_menu") : c("open_menu")}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <MenuOutlined />
          </button>
          <h1>{title}</h1>
          <div className="lb-bar-right">{barRight}</div>
        </header>
        {notice}
        <main className={`lb-content ${legacy ? "lb-content--legacy" : ""}`}>
          <ErrorBoundary watch={location.pathname}>{children}</ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

export function Notice({ tone = "amber", children, action }) {
  return (
    <div className={`lb-notice lb-notice--${tone}`} role={tone === "red" ? "alert" : "status"}>
      <span>{children}</span>
      {action}
    </div>
  );
}

export function Panel({ title, sub, extra, children, bodyStyle }) {
  return (
    <section className="lb-panel">
      {(title || extra) && (
        <div className="lb-panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p>{sub}</p>}
          </div>
          {extra}
        </div>
      )}
      <div className="lb-panel-body" style={bodyStyle}>
        {children}
      </div>
    </section>
  );
}
