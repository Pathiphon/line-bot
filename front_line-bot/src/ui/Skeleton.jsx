import React from "react";
import "./skeleton.css";

// Loading placeholders in the panel world. They take the shape of what is coming, never a spinner.
// Every block is aria-hidden; the wrapper announces "loading" once through aria-busy + a hidden label.

const WIDTHS = ["72%", "48%", "86%", "60%", "40%", "78%", "54%"];
export const skWidth = (i) => WIDTHS[i % WIDTHS.length];

/** One grey bar. */
export function Sk({ w = "100%", h = 12, r, className = "", style }) {
  return (
    <span
      className={`lb-sk ${className}`}
      aria-hidden="true"
      style={{ width: w, height: h, borderRadius: r, ...style }}
    />
  );
}

function Busy({ label = "Loading", className = "", children, style }) {
  return (
    <div className={className} aria-busy="true" style={style}>
      <span className="lb-sk-vh">{label}</span>
      {children}
    </div>
  );
}

/** Rows shaped like a table: a header line and n rows of cells. */
export function TableSkeleton({ rows = 6, cols = 4, label }) {
  return (
    <Busy label={label} className="lb-sk-table">
      <div className="lb-sk-tr is-head">
        {Array.from({ length: cols }, (_, c) => (
          <Sk key={c} w={c === 0 ? "40%" : "30%"} h={10} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div className="lb-sk-tr" key={r}>
          {Array.from({ length: cols }, (_, c) => (
            <Sk key={c} w={skWidth(r + c * 2)} />
          ))}
        </div>
      ))}
    </Busy>
  );
}

/** A screen's worth of content: heading, toolbar and a table. Used while a screen's code or data loads. */
export function PageSkeleton({ label, rows = 6 }) {
  return (
    <Busy label={label} className="lb-sk-page">
      <div className="lb-sk-head">
        <Sk w={180} h={18} />
        <Sk w={260} h={11} />
      </div>
      <div className="lb-sk-bar">
        <Sk w={220} h={36} r={8} />
        <Sk w={96} h={36} r={8} style={{ marginLeft: "auto" }} />
      </div>
      <TableSkeleton rows={rows} cols={4} />
    </Busy>
  );
}

/** The whole panel before the account status arrives: navy rail, top bar, a scorebug-sized strip and panels. */
export function ShellSkeleton({ label }) {
  return (
    <Busy label={label} className="lb-app lb-sk-shell">
      <aside className="lb-sk-rail">
        <div className="lb-sk-brand">
          <Sk w={32} h={30} r={6} className="is-dark" />
          <Sk w={96} h={12} className="is-dark" />
        </div>
        {Array.from({ length: 7 }, (_, i) => (
          <Sk key={i} w={skWidth(i + 3)} h={12} className="is-dark lb-sk-navitem" />
        ))}
      </aside>
      <div className="lb-sk-main">
        <div className="lb-sk-topbar">
          <Sk w={160} h={16} />
          <Sk w={220} h={32} r={8} style={{ marginLeft: "auto" }} />
        </div>
        <div className="lb-sk-content">
          <Sk w="100%" h={72} r={10} />
          <div className="lb-sk-cols">
            <div className="lb-sk-card">
              <PageSkeleton rows={5} />
            </div>
            <div className="lb-sk-card">
              <Sk w={120} h={14} />
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="lb-sk-meter">
                  <Sk w={skWidth(i)} h={11} />
                  <Sk w="100%" h={8} r={99} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Busy>
  );
}

/** The public home page before its code arrives: navy nav, hero copy, the day rail and the phone. */
export function HomeSkeleton({ label }) {
  return (
    <Busy label={label} className="lb-sk-home">
      <div className="lb-sk-hnav">
        <Sk w={38} h={34} r={6} className="is-dark" />
        <Sk w={84} h={14} className="is-dark" />
        <div className="lb-sk-hlinks">
          {[96, 118, 64, 52].map((w, i) => (
            <Sk key={i} w={w} h={12} className="is-dark" />
          ))}
        </div>
        <div className="lb-sk-hact">
          <Sk w={138} h={40} r={99} className="is-dark lb-sk-hlang" />
          <Sk w={92} h={40} r={8} className="is-dark lb-sk-hghost" />
          <Sk w={96} h={40} r={8} className="is-dark" />
        </div>
      </div>
      <div className="lb-sk-hday">
        <div className="lb-sk-hero">
          <Sk w="88%" h={52} r={10} />
          <Sk w="62%" h={52} r={10} />
          <div className="lb-sk-hlede">
            <Sk w="94%" h={14} />
            <Sk w="98%" h={14} />
            <Sk w="36%" h={14} />
          </div>
          <div className="lb-sk-hbtns">
            <Sk w={170} h={52} r={10} />
            <Sk w={180} h={52} r={10} />
          </div>
          <div className="lb-sk-hclock">
            <Sk w={196} h={84} r={10} />
            <div>
              <Sk w={150} h={12} />
              <Sk w={210} h={14} />
            </div>
          </div>
        </div>
        <div className="lb-sk-hrail" aria-hidden="true">
          {[14, 32, 44, 66, 86].map((t) => (
            <span key={t} style={{ top: `${t}%` }}>
              <Sk w={36} h={10} />
              <i />
              <Sk w={52} h={10} />
            </span>
          ))}
        </div>
        <div className="lb-sk-hphone" aria-hidden="true">
          <div className="lb-sk-hscreen">
            <div className="lb-sk-hbar">
              <Sk w={28} h={28} r={99} className="is-dark" />
              <Sk w={90} h={12} className="is-dark" />
            </div>
            <Sk w="78%" h={210} r={14} className="is-chat" />
            <Sk w="44%" h={22} r={99} className="is-chat lb-sk-hstamp" />
            <Sk w="78%" h={230} r={14} className="is-chat" />
          </div>
        </div>
      </div>
    </Busy>
  );
}

/** Sign-in screens: the centred card on navy. */
export function AuthSkeleton({ label }) {
  return (
    <Busy label={label} className="lb-sk-auth">
      <div className="lb-sk-authcol">
        <div className="lb-sk-brand">
          <Sk w={34} h={30} r={6} className="is-dark" />
          <Sk w={76} h={14} className="is-dark" />
        </div>
        <div className="lb-sk-authcard">
          <Sk w="70%" h={22} />
          <Sk w="86%" h={12} />
          <Sk w={70} h={11} style={{ marginTop: 18 }} />
          <Sk w="100%" h={44} r={8} />
          <Sk w={60} h={11} style={{ marginTop: 6 }} />
          <Sk w="100%" h={44} r={8} />
          <Sk w="100%" h={44} r={8} style={{ marginTop: 10 }} />
        </div>
      </div>
    </Busy>
  );
}

/**
 * The first paint of any route while its chunk downloads. Picks the skeleton by path:
 * "/" the home page; "/admin" and "/login" the panel shell when a session exists, else the sign-in card.
 */
export function BootSkeleton({ hasSession }) {
  const path = typeof window !== "undefined" ? window.location.pathname : "/";
  if (path.startsWith("/admin") || path.startsWith("/login")) {
    return hasSession && hasSession(path) ? <ShellSkeleton /> : <AuthSkeleton />;
  }
  return <HomeSkeleton />;
}
