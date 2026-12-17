import React, { useEffect, useRef, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { getLimit } from "../../../config/owner/subscriptionLimits";
import { Answer } from "../Keyword/Answer";
import { answerTo, TalkLog, useCardTaps } from "../Keyword/Talk";
import { fmt } from "./GameSetDrawer";

// The phone on the right of the composer: how the message looks in the chat, or as the
// notification and chat-list line. Card texts follow the customer's Flex language, as the bot sends them.

export const LABELS = {
  TH: { rate: "อัตราชนะเกม", stats: "สถิติผู้เล่น", win: "ชนะ", spin: "ฟรีสปิน", mul: "คูณ", bonus: "รับโบนัส" },
  MM: { rate: "ဂိမ်း၏အနိုင်ရနှုန်း", stats: "ကစားသမားစာရင်းဇယားများ", win: "အနိုင်ရ", spin: "အခမဲ့လှည့်ဖျား", mul: "အမြှောက်", bonus: "ဘောနပ်ရယူရန်" },
  EN: { rate: "Game win rate", stats: "Player statistics", win: "Win", spin: "Free spin", mul: "Multiply", bonus: "Receive a bonus" },
};

const Chevrons = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 3l5 5-5 5M8 3l5 5-5 5" />
  </svg>
);

export function FirstCard({ owner }) {
  return (
    <div className="lb-ph-card" style={{ background: owner.theme_color || "#4d0000", color: "#fff" }}>
      <img src={imgUrl(owner.img_firstcard)} onError={onImgError} alt="" className="is-wide" />
      <div className="lb-ph-first">
        <div className="lb-ph-first-head">{owner.header_txt}</div>
        <span className="lb-ph-slide">
          <Chevrons />
          Slide
          <Chevrons />
        </span>
        <div className="lb-ph-first-body">{owner.contant_txt}</div>
        <div className="lb-ph-first-btns">
          <img src={imgUrl(owner.btn_login)} onError={onImgError} alt="" />
          <img src={imgUrl(owner.btn_register)} onError={onImgError} alt="" />
        </div>
      </div>
    </div>
  );
}

export function GameCard({ g, L }) {
  return (
    <div className="lb-ph-card" style={{ background: g.hex || "#333", color: "#fff" }}>
      <img src={imgUrl(g.img)} onError={onImgError} alt="" className="is-wide" />
      <div className="lb-ph-game">
        <div className="lb-ph-game-head">
          <img src={imgUrl(g.logo)} onError={onImgError} alt="" />
          <div>
            <div className="lb-ph-small">{L.rate}</div>
            <div className="lb-ph-game-name">{g.name}</div>
            <div className="lb-ph-small is-dim">{L.stats}</div>
          </div>
        </div>
        <div className="lb-ph-bar">
          <div style={{ width: `${Math.min(100, Math.max(0, g.winrate))}%` }}>
            <span className="num">{g.winrate}%</span>
          </div>
        </div>
        <div className="lb-ph-stats">
          <div>
            <div className="lb-ph-small">{L.win}</div>
            <div className="num">{g.winrate}%</div>
          </div>
          <div>
            <div className="lb-ph-small">{L.spin}</div>
            <div className="num">{g.spin}%</div>
          </div>
          <div>
            <div className="lb-ph-small">{L.mul}</div>
            <div className="num">x{fmt(g.multiply)}</div>
          </div>
        </div>
        <div className="lb-ph-dash" />
      </div>
    </div>
  );
}

// `art` replaces the picture where there is none of the customer's own to show (the plan page).
// onBonus: the card's button can be pressed.
export function PromoCard({ p, art, owner, L, onBonus }) {
  return (
    <div className="lb-ph-card" style={{ background: owner.theme_color || "#4d0000" }}>
      <div style={{ position: "relative" }}>
        {art || <img src={imgUrl(p.img_promotion)} onError={onImgError} alt="" className="is-square" />}
        <span className="lb-ph-hot">HOT</span>
      </div>
      <div className="lb-ph-promo-foot">
        {onBonus ? (
          <button type="button" onClick={onBonus}>
            {L.bonus}
          </button>
        ) : (
          <span>{L.bonus}</span>
        )}
      </div>
    </div>
  );
}

// The game cards a send would show, in the shape the cards above draw.
export const gameCards = (data) => {
  if (data.source === "mine") return data.sample ?? [];
  return (data.schedules ?? []).slice(0, 5).map((s) => ({
    id: s.id,
    name: s.game?.game_name,
    img: s.game?.img_game,
    hex: s.game?.hex_color,
    logo: s.game?.game_provider?.img_provider,
    winrate: s.winrate,
    spin: s.spin,
    multiply: s.multiply,
  }));
};

// The list of chats with the notification over it: where the notification text (altText) is read.
export function ChatList({ t, icon, account, clock, alt }) {
  return (
    <div className="lb-ph-list">
      <div className="lb-ph-bar-top is-title">{t("cmp_list_title")}</div>
      <div className="lb-ph-search">{t("cmp_list_search")}</div>
      <div className="lb-ph-row is-new">
        <img src={icon} onError={onImgError} alt="" />
        <div>
          <div className="lb-ph-row-top">
            <b>{account}</b>
            <span className="num">{clock}</span>
          </div>
          <div className="lb-ph-row-top">
            <span className="lb-ph-row-alt">{alt}</span>
            <span className="lb-ph-unread num">1</span>
          </div>
        </div>
      </div>
      {[46, 38, 52, 30, 44].map((w, i) => (
        <div key={i} className="lb-ph-row is-ghost" aria-hidden>
          <span />
          <div>
            <i style={{ width: `${w}%` }} />
            <i style={{ width: `${w + 22}%` }} />
          </div>
        </div>
      ))}
      <div className="lb-ph-notif">
        <img src={icon} onError={onImgError} alt="" />
        <div>
          <div className="lb-ph-notif-top">
            <span>LINE</span>
            <span>{t("cmp_list_now")}</span>
          </div>
          <b>{account}</b>
          <div className="lb-ph-row-alt">{alt}</div>
        </div>
      </div>
    </div>
  );
}

// keyword: the chosen one when its answer is sent; the buttons of its card can be pressed.
export default function PhonePreview({ t, view, onView, owner, account, alt, type, data, keyword, clock, dayStamp, note }) {
  const L = LABELS[owner?.language] || LABELS.EN;
  const icon = imgUrl(owner?.img_icon);
  const altShown = alt || t("cmp_alt_empty");

  // Turning the first card on adds it at the far left of the game carousel, out of sight if the
  // carousel was scrolled; bring the carousel back to its start whenever the switch changes.
  const gameRail = useRef(null);
  const firstOn = data.firstCard !== false;
  const lastFirst = useRef(firstOn);
  useEffect(() => {
    if (lastFirst.current === firstOn) return;
    lastFirst.current = firstOn;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    gameRail.current?.scrollTo({ left: 0, behavior: calm ? "auto" : "smooth" });
  }, [firstOn]);

  const [log, setLog] = useState([]);
  const chat = useRef(null);
  const taps = useCardTaps((said) => setLog((old) => [...old.slice(-30), { me: said }, answerTo(data.list || [], getLimit("keyword_limit"), said)]));
  useEffect(() => setLog([]), [keyword]);
  useEffect(() => {
    if (chat.current && log.length) chat.current.scrollTop = chat.current.scrollHeight;
  }, [log]);

  let content = <div className="lb-ph-bub is-hint">{t("cmp_preview_hint")}</div>;
  if (type === "text" && data.text) {
    content = (
      <>
        <div className="lb-ph-bub">{data.text}</div>
        <span className="lb-ph-time num">{clock}</span>
      </>
    );
  } else if (type === "image" && data.previewUrl) {
    content = (
      <>
        <img src={data.previewUrl} alt={t("cmp_image_alt")} className="lb-ph-img" />
        <span className="lb-ph-time num">{clock}</span>
      </>
    );
  } else if (keyword) {
    content = <Answer k={keyword} live />;
  } else if (type === "promotion" && data.promos?.length && owner) {
    content = (
      <div className="lb-ph-carousel">
        {data.promos.map((p) => (
          <PromoCard key={p.id} p={p} owner={owner} L={L} />
        ))}
      </div>
    );
  } else if (type === "gameTime" && owner) {
    const cards = gameCards(data);
    if (cards.length) {
      content = (
        <div className="lb-ph-carousel" ref={gameRail}>
          {firstOn && <FirstCard owner={owner} />}
          {cards.map((g) => (
            <GameCard key={g.id} g={g} L={L} />
          ))}
        </div>
      );
    }
  }

  return (
    <aside className="lb-cmp-panel lb-cmp-preview" aria-label={t("cmp_preview")}>
      <div className="lb-cmp-ph">
        <h2>{t("cmp_preview")}</h2>
        <div className="lb-cmp-seg is-small">
          <button type="button" aria-pressed={view === "chat"} onClick={() => onView("chat")}>
            {t("cmp_view_chat")}
          </button>
          <button type="button" aria-pressed={view === "list"} onClick={() => onView("list")}>
            {t("cmp_view_list")}
          </button>
        </div>
      </div>
      <div className="lb-ph-wrap">
        <div className="lb-ph-frame">
          <div className="lb-ph-screen">
            {view === "chat" ? (
              <>
                <div className="lb-ph-bar-top">
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M10 3L5 8l5 5" />
                  </svg>
                  <img src={icon} onError={onImgError} alt="" />
                  <span>{account}</span>
                </div>
                <div className="lb-ph-chat" ref={chat} {...(keyword ? taps : {})}>
                  <span className="lb-ph-day">{dayStamp}</span>
                  <div className="lb-ph-msg">
                    <img src={icon} onError={onImgError} alt="" className="lb-ph-avatar" />
                    {content}
                  </div>
                  {keyword && <TalkLog log={log} owner={owner} />}
                </div>
                <div className="lb-ph-input">Aa</div>
              </>
            ) : (
              <ChatList t={t} icon={icon} account={account} clock={clock} alt={altShown} />
            )}
          </div>
        </div>
        <p className="lb-ph-note">{note}</p>
      </div>
    </aside>
  );
}
