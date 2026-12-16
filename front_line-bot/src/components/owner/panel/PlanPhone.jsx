import React, { useEffect, useState } from "react";
import apiauth from "../../../config/owner/apiauth";
import { useCopy } from "../../../ui/copy";
import { imgUrl } from "../Broadcast/GameSetDrawer";
import { GameCard, LABELS, PromoCard } from "../Broadcast/PhonePreview";
import { ChatHint, ChatMenu } from "../Game/parts";
import { SAMPLE_COUNT, SampleArt } from "./samplePromos";

// Demonstration numbers for the game cards: [win, free spin, multiply].
const NUMBERS = [
  [82, 64, 500],
  [76, 58, 300],
  [93, 71, 1000],
];
const NOBODY = new Set();

// The customer's colours and language at once; their providers and a few games only when a scene shows them.
function usePreviewData(needGames) {
  const [shop, setShop] = useState(null);
  const [menu, setMenu] = useState(null); // { providers, name, cards }, null = not loaded yet

  useEffect(() => {
    let live = true;
    apiauth
      .get("api/game_provider/previewOwner")
      .then((res) => live && setShop(res.data))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const wanted = needGames && !menu;
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    (async () => {
      const found = { providers: [], name: "", cards: [] };
      try {
        const all = (await apiauth.get("api/game_provider/allProviderOnOwner/me")).data;
        found.providers = all.filter((p) => Number(p.status) === 0 && p.game_provider);
        const first = found.providers.find((p) => p.game_count > 0);
        if (first) {
          found.name = String(first.game_provider.provider_name || "").toUpperCase();
          const games = (await apiauth.get(`api/game/allGameOwner/${first.providerId}`)).data;
          found.cards = games
            .filter((g) => Number(g.status) === 0)
            .slice(0, NUMBERS.length)
            .map((g, i) => ({
              id: g.id,
              name: g.game_name,
              img: g.img_game,
              hex: g.hex_color,
              logo: first.game_provider.img_provider,
              winrate: NUMBERS[i][0],
              spin: NUMBERS[i][1],
              multiply: NUMBERS[i][2],
            }));
        }
      } catch {
        // The preview is a picture, not the point of the page: without games it says where they would be.
      }
      if (live) setMenu(found);
    })();
    return () => {
      live = false;
    };
  }, [wanted]);

  return { shop, menu };
}

/**
 * The member's phone: what one feature (`row`) looks like in the chat on one plan.
 * `limit` is that feature's limit on the plan, `promos` the plan's promotion limit.
 */
export default function PlanPhone({ owner, row, limit, promos, planName, moving }) {
  const { c, lang } = useCopy();
  const games = row === "bonus" || row === "gameTime";
  const { shop, menu } = usePreviewData(games);
  const look = { ...(shop || {}), name: owner?.name || "LINE Bot" };
  const L = LABELS[look.language] || LABELS[lang === "en" ? "EN" : "TH"];
  const icon = owner?.img_icon;

  const face = icon ? <img src={imgUrl(icon)} alt="" className="lb-ph-avatar" /> : <span className="lb-ph-avatar lb-pl-letter">{look.name.slice(0, 1).toUpperCase()}</span>;
  const me = (text, at) => (
    <div className="lb-pl-me">
      <span className="lb-ph-time num">{at}</span>
      <p>{text}</p>
    </div>
  );
  const bot = (children) => (
    <div className="lb-ph-msg">
      {face}
      {children}
    </div>
  );
  const stamp = (text, at) => (
    <span className="lb-ph-day">
      {text} {at && <span className="num">{at}</span>}
    </span>
  );
  const promoCards = () => (
    <div className="lb-ph-carousel">
      {Array.from({ length: Math.min(promos, SAMPLE_COUNT) }, (_, i) => (
        <PromoCard key={i} art={<SampleArt index={i} lang={lang} />} owner={look} L={L} />
      ))}
    </div>
  );
  const gameCards = (from, to) => {
    const cards = (menu?.cards || []).slice(from, to);
    if (!cards.length) return <ChatHint>{c("pv_no_games")}</ChatHint>;
    return (
      <div className="lb-ph-carousel">
        {cards.map((g) => (
          <GameCard key={g.id} g={g} L={L} />
        ))}
      </div>
    );
  };

  const on = row === "bonus" || limit > 0;
  const scenes = {
    bonus: () => (
      <>
        {me("BONUSTIME", "19:30")}
        {menu && bot(menu.providers.length ? <ChatMenu owner={look} providers={menu.providers} picked={NOBODY} /> : <ChatHint>{c("pv_no_games")}</ChatHint>)}
      </>
    ),
    promotion: () =>
      on ? (
        <>
          {me("PROMOTION", "19:30")}
          {bot(promoCards())}
        </>
      ) : (
        <>
          {me("PROMOTION", "19:30")}
          {me(c("pv_ask_promo"), "19:34")}
          {stamp(c("pv_silent"))}
        </>
      ),
    keyword: () => (
      <>
        {me(c("pv_ask"), "02:14")}
        {on ? (
          <>
            {bot(<div className="lb-ph-bub">{c("pv_answer")}</div>)}
            {me(c("pv_thanks"), "02:15")}
          </>
        ) : (
          stamp(c("pv_silent"))
        )}
      </>
    ),
    gameTime: () =>
      on ? (
        <>
          {stamp(c("pv_morning"))}
          {menu && bot(gameCards(0, 2))}
          {stamp(c("pv_evening"))}
          {menu && bot(gameCards(2, 3))}
        </>
      ) : (
        <>
          {menu?.name && me(`BONUSTIME_${menu.name}`, "19:30")}
          {stamp(c("pv_random"))}
          {menu && bot(gameCards(0, 3))}
        </>
      ),
    broadcast: () =>
      on ? (
        <>
          {stamp(c("pv_today"), "12:00")}
          {bot(promos > 0 ? promoCards() : <div className="lb-ph-bub">{c("pv_daily_text")}</div>)}
        </>
      ) : (
        <>
          {stamp(c("pv_today"))}
          {stamp(c("pv_nothing"))}
        </>
      ),
    daily: () =>
      on ? (
        <>
          {stamp(c("pv_yesterday"), "18:00")}
          {bot(<div className="lb-ph-bub">{c("pv_daily_text")}</div>)}
          {stamp(c("pv_today"), "18:00")}
          {bot(<div className="lb-ph-bub">{c("pv_daily_text")}</div>)}
        </>
      ) : (
        <>
          {stamp(c("pv_yesterday"))}
          {stamp(c("pv_today"))}
          {stamp(c("pv_nothing"))}
        </>
      ),
  };

  return (
    <>
      <p className="lb-pl-cap" aria-live="polite">
        <b>{c(on ? `pv_c_${row}` : `pv_c_${row}_0`, { n: limit })}</b>
        {c("pv_when", { plan: planName })}
      </p>
      <div className="lb-ph-frame">
        <div className="lb-ph-screen">
          <div className="lb-ph-bar-top">
            {face}
            <span>{look.name}</span>
          </div>
          {/* A new key per scene: the messages arrive again, one after the other. */}
          <div className={`lb-ph-chat${moving ? " is-new" : ""}`} key={`${row}-${planName}`}>
            {scenes[row]()}
          </div>
        </div>
      </div>
    </>
  );
}
