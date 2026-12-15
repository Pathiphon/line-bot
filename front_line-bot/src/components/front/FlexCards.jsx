import React from "react";

/*
 * HTML replicas of the Flex bubbles the bot sends (see back_line-bot/app/controllers/function/*.js
 * and buildBonustimeFlex in line.controller.js). Sizes are in em so one card scales with --bw.
 * All names, figures and artwork here are demonstration content.
 */

export const LABELS = {
  TH: { rate: "อัตราชนะเกม", stats: "สถิติผู้เล่น", win: "ชนะ", spin: "ฟรีสปิน", mult: "คูณ", bonus: "รับโบนัส", login: "เข้าสู่ระบบ", register: "สมัครสมาชิก" },
  EN: { rate: "Game win rate", stats: "Player statistics", win: "Win", spin: "Free spin", mult: "Multiply", bonus: "Receive a bonus", login: "Log in", register: "Register" },
  MM: { rate: "ဂိမ်း၏အနိုင်ရနှုန်း", stats: "ကစားသမားစာရင်းဇယားများ", win: "အနိုင်ရ", spin: "အခမဲ့လှည့်ဖျား", mult: "အမြှောက်", bonus: "ဘောနပ်ရယူရန်", login: "Log in", register: "Register" },
};

// site: the page language ("th" | "en"). It sets the customer-authored demo content (names, header text,
// artwork text); lang sets the labels the backend writes in the card language (TH / EN / MM).
export const DEMO = {
  th: {
    name: "เว็บของคุณ", header: "ยินดีต้อนรับสู่เว็บของคุณ", content: "อัปเดตเวลาโบนัสทุกช่วง เลือกค่ายแล้วดูได้เลย",
    bannerSub: "โลโก้ รูป และข้อความของคุณ", weekly: ["กิจกรรม", "ประจำสัปดาห์"], daily: "โปรประจำวัน", refer: "แนะนำเพื่อน",
    games: { forest: "ป่ามรกต", pearl: "ราชินีไข่มุก", chest: "หีบสมบัติ" },
    gameAria: "การ์ดเกม", rateAria: "อัตราชนะ", firstAria: "การ์ดแรกของแบรนด์", menuAria: "การ์ดเลือกค่าย", promoAria: "การ์ดโปรโมชั่น",
  },
  en: {
    name: "Your website", header: "Welcome to your website", content: "Bonus times updated every period. Pick a provider to see them.",
    bannerSub: "Your logo, images and text", weekly: ["Weekly", "event"], daily: "Daily promo", refer: "Refer a friend",
    games: { forest: "Emerald Forest", pearl: "Pearl Queen", chest: "Treasure Chest" },
    gameAria: "Game card", rateAria: "win rate", firstAria: "Brand first card", menuAria: "Provider menu card", promoAria: "Promotion card",
  },
};
const MARK = "W";

export const PROVIDERS = [
  { code: "NOVA", bg: "#f2c14e", ink: "#3a2500" },
  { code: "KOI", bg: "#e4572e", ink: "#fff" },
  { code: "ZEN", bg: "#2e294e", ink: "#f4f1de" },
  { code: "ORB", bg: "#1b998b", ink: "#fff" },
  { code: "TIDE", bg: "#3d5a80", ink: "#e0fbfc" },
  { code: "LYNX", bg: "#f4f1de", ink: "#2e294e" },
  { code: "MOSS", bg: "#5c7c3a", ink: "#f4f1de" },
  { code: "VOLT", bg: "#111", ink: "#f2c14e" },
  { code: "AX", bg: "#9a348e", ink: "#fff" },
];

export const GAMES = {
  forest: { name: "ป่ามรกต", color: "#0f4d3c" },
  pearl: { name: "ราชินีไข่มุก", color: "#1d3a6b" },
  chest: { name: "หีบสมบัติ", color: "#6b3410" },
};

/* ---------- authored demo artwork (16:9 and 1:1) ---------- */

function Art({ kind, theme, site = "th" }) {
  const d = DEMO[site];
  switch (kind) {
    case "forest":
      return (
        <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="160" height="90" fill="#123d33" />
          <circle cx="118" cy="26" r="13" fill="#f3e9c6" />
          <circle cx="123" cy="22" r="11" fill="#123d33" />
          <path d="M0 70 L22 30 L44 70Z M30 76 L55 22 L80 76Z M68 80 L92 36 L116 80Z M104 84 L132 40 L160 84Z" fill="#1f6b52" />
          <path d="M-6 90 L18 52 L42 90Z M38 90 L66 44 L94 90Z M88 90 L114 56 L140 90Z" fill="#2f9a6f" />
          <rect y="84" width="160" height="6" fill="#0b2a22" />
        </svg>
      );
    case "pearl":
      return (
        <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="160" height="90" fill="#16305a" />
          <path d="M0 58 Q20 50 40 58 T80 58 T120 58 T160 58 V90 H0Z" fill="#24508f" />
          <path d="M0 70 Q20 62 40 70 T80 70 T120 70 T160 70 V90 H0Z" fill="#3b74c0" />
          <path d="M52 62 Q80 18 108 62Z" fill="#e9b8c6" />
          <path d="M58 62 Q80 28 102 62Z" fill="#f6d9e1" />
          <circle cx="80" cy="54" r="9" fill="#fbf7ef" />
          <circle cx="77" cy="51" r="3" fill="#fff" />
          <circle cx="30" cy="22" r="2" fill="#fbf7ef" /><circle cx="136" cy="16" r="1.6" fill="#fbf7ef" /><circle cx="124" cy="34" r="1.2" fill="#fbf7ef" />
        </svg>
      );
    case "chest":
      return (
        <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="160" height="90" fill="#4a230b" />
          <rect y="70" width="160" height="20" fill="#2f1607" />
          <path d="M50 46 Q80 18 110 46Z" fill="#a0521d" />
          <rect x="50" y="46" width="60" height="30" rx="2" fill="#b8642a" />
          <rect x="50" y="52" width="60" height="5" fill="#f2c14e" />
          <rect x="76" y="50" width="8" height="12" rx="1.5" fill="#f2c14e" />
          <ellipse cx="38" cy="76" rx="9" ry="3" fill="#f2c14e" /><ellipse cx="38" cy="72" rx="9" ry="3" fill="#ffd96a" />
          <ellipse cx="124" cy="77" rx="9" ry="3" fill="#f2c14e" /><ellipse cx="124" cy="73" rx="9" ry="3" fill="#f2c14e" /><ellipse cx="124" cy="69" rx="9" ry="3" fill="#ffd96a" />
        </svg>
      );
    case "brand":
      return (
        <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="160" height="90" fill={theme} />
          <rect width="160" height="90" fill="#000" opacity=".28" />
          <path d="M-10 90 L60 0 H90 L20 90Z" fill="#fff" opacity=".08" />
          <path d="M40 90 L110 0 H124 L54 90Z" fill="#fff" opacity=".06" />
          <circle cx="146" cy="72" r="30" fill={theme} />
          <circle cx="146" cy="72" r="20" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
          <text x="14" y="42" fill="#fff" fontFamily="Anuphan, sans-serif" fontWeight="600" fontSize={site === "th" ? 17 : 15}>{d.name}</text>
          <text x="14" y="58" fill="#fff" fillOpacity=".75" fontFamily="Anuphan, sans-serif" fontSize="8">{d.bannerSub}</text>
        </svg>
      );
    case "promoNew":
      return (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <rect width="100" height="100" fill="#1a1a2e" />
          <rect x="8" y="8" width="84" height="84" rx="4" fill="none" stroke="#f2c14e" strokeWidth="1" />
          <rect x="30" y="20" width="40" height="34" rx="3" fill="none" stroke="#f2c14e" strokeWidth="2.5" />
          <path d="M30 30 H70 M40 15 V24 M60 15 V24" stroke="#f2c14e" strokeWidth="2.5" strokeLinecap="round" />
          <text x="50" y="68" textAnchor="middle" fill="#fff" fontFamily="Anuphan, sans-serif" fontWeight="600" fontSize="11">{d.weekly[0]}</text>
          <text x="50" y="80" textAnchor="middle" fill="#fff" fontFamily="Anuphan, sans-serif" fontWeight="600" fontSize="9">{d.weekly[1]}</text>
        </svg>
      );
    case "promoDaily":
      return (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <rect width="100" height="100" fill="#0d3b66" />
          <circle cx="50" cy="40" r="20" fill="none" stroke="#faf0ca" strokeWidth="3" />
          <path d="M50 28 V40 L58 46" stroke="#faf0ca" strokeWidth="3" fill="none" strokeLinecap="round" />
          <text x="50" y="76" textAnchor="middle" fill="#faf0ca" fontFamily="Anuphan, sans-serif" fontWeight="600" fontSize="11">{d.daily}</text>
          <text x="50" y="88" textAnchor="middle" fill="#faf0ca" fillOpacity=".7" fontFamily="Kanit, sans-serif" fontSize="7">12:00 – 14:00</text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <rect width="100" height="100" fill="#3a1c71" />
          <circle cx="40" cy="38" r="10" fill="none" stroke="#ffaf7b" strokeWidth="2.5" />
          <circle cx="62" cy="40" r="8" fill="none" stroke="#ffaf7b" strokeWidth="2.5" />
          <path d="M24 62 Q40 48 56 62 M50 62 Q62 52 76 62" fill="none" stroke="#ffaf7b" strokeWidth="2.5" strokeLinecap="round" />
          <text x="50" y="80" textAnchor="middle" fill="#fff" fontFamily="Anuphan, sans-serif" fontWeight="600" fontSize="11">{d.refer}</text>
        </svg>
      );
  }
}

function Mark({ theme }) {
  return (
    <span className="fx-mark" style={{ color: theme }} aria-hidden="true">
      {MARK}
    </span>
  );
}

/* first card: theme-colour body, logo + header, content, login/register image buttons */
export function FirstCard({ theme, lang = "TH", site = "th" }) {
  const d = DEMO[site];
  const L = LABELS[lang];
  return (
    <div className="fx" aria-label={d.firstAria}>
      <div className="fx-hero"><Art kind="brand" theme={theme} site={site} /></div>
      <div className="fx-body" style={{ background: theme }}>
        <div className="fx-head">
          <Mark theme={theme} />
          <b>{d.header}</b>
        </div>
        <p className="fx-text">{d.content}</p>
        <div className="fx-btns">
          <span className="fx-imgbtn is-login">{L.login}</span>
          <span className="fx-imgbtn is-reg">{L.register}</span>
        </div>
      </div>
    </div>
  );
}

/* bonus-time menu: theme header with logo, grid of provider logos three per row */
export function ProviderCard({ theme, site = "th" }) {
  const d = DEMO[site];
  return (
    <div className="fx fx--menu" aria-label={d.menuAria}>
      <div className="fx-menuhead" style={{ background: theme }}>
        <Mark theme={theme} />
        <b>{d.name}</b>
      </div>
      <div className="fx-grid" style={{ background: theme }}>
        {PROVIDERS.map((p) => (
          <span key={p.code} style={{ background: p.bg, color: p.ink }}>{p.code}</span>
        ))}
      </div>
    </div>
  );
}

/* game card: 16:9 game art, body in the game's colour, win-rate bar, win / spin / multiply */
export function GameCard({ game, provider = PROVIDERS[0], win, spin, mult, lang = "TH", site = "th" }) {
  const d = DEMO[site];
  const g = { ...GAMES[game], name: d.games[game] };
  const L = LABELS[lang];
  return (
    <div className="fx" aria-label={`${d.gameAria} ${g.name}, ${d.rateAria} ${win}%`}>
      <div className="fx-hero"><Art kind={game} /></div>
      <div className="fx-body fx-body--game" style={{ background: g.color }}>
        <div className="fx-gamehead">
          <span className="fx-prov" style={{ background: provider.bg, color: provider.ink }}>{provider.code}</span>
          <div>
            <small>{L.rate}</small>
            <b>{g.name}</b>
            <small className="dim">{L.stats}</small>
          </div>
        </div>
        <div className="fx-bar"><span style={{ width: `${win}%` }}><em>{win}%</em></span></div>
        <div className="fx-stats">
          <span><small>{L.win}</small><b>{win}%</b></span>
          <span><small>{L.spin}</small><b>{spin}%</b></span>
          <span><small>{L.mult}</small><b>x{mult}</b></span>
        </div>
        <div className="fx-dash" />
      </div>
    </div>
  );
}

/* promotion card: square image with HOT tag, theme-colour bonus button */
export function PromoCard({ art, theme, lang = "TH", site = "th" }) {
  return (
    <div className="fx fx--promo" aria-label={DEMO[site].promoAria}>
      <div className="fx-square">
        <Art kind={art} site={site} />
        <span className="fx-hot">HOT</span>
      </div>
      <div className="fx-promofoot" style={{ background: theme }}>
        <span>{LABELS[lang].bonus}</span>
      </div>
    </div>
  );
}
