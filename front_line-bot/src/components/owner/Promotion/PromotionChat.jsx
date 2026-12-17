import React, { useEffect, useRef, useState } from "react";
import { useCopy } from "../../../ui/copy";
import { LABELS, PromoCard } from "../Broadcast/PhonePreview";
import { BotSays, ChatTop, PhonePanel } from "../Game/parts";
import "../Keyword/keyword.css";

// What the bot answers when there is nothing to show (back_line-bot: line.controller.js).
const NONE = {
  TH: "ติดตามโปรโมชั่นใหม่ๆเร็วๆนี้",
  MM: "မကြာခင်မှာ ထွက်ရှိလာမယ့် ပရိုမိုးရှင်းအသစ်တွေကို စောင့်မျှော်ပေးကြပါဦး!",
  EN: "Stay tuned for new promotions coming soon!",
};

// The chat beside the list: a member types PROMOTION and the bot sends the open promotions in order.
// items: the ones that are sent; at: { id } of the one to bring into view, a new object each time.
export default function PromotionChat({ owner, items, failed, at, open, onClose }) {
  const { c } = useCopy();
  const [said, setSaid] = useState([]); // reply texts sent by pressing the card's button
  const rail = useRef(null);
  const chat = useRef(null);

  useEffect(() => {
    const card = at && rail.current?.querySelector(`[data-promo="${at.id}"]`);
    if (!card) return;
    setSaid([]);
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    rail.current.scrollTo({ left: card.offsetLeft - rail.current.firstElementChild.offsetLeft, behavior: calm ? "auto" : "smooth" });
  }, [at, open]);
  useEffect(() => {
    if (said.length) chat.current.scrollTop = chat.current.scrollHeight;
  }, [said]);

  const L = LABELS[owner?.language] || LABELS.EN;
  return (
    <PhonePanel title={c("kw_on_phone")} note={c(failed ? "pr_note_fail" : items?.length ? "pr_note" : "pr_note_none")} open={open} onClose={onClose}>
      <ChatTop owner={owner} />
      <div className="lb-ph-chat" ref={chat}>
        <span className="lb-gp-me">PROMOTION</span>
        {owner && items && (
          <BotSays owner={owner}>
            {items.length ? (
              <div className="lb-ph-carousel" ref={rail}>
                {items.map((p) => (
                  <div key={p.id} className="lb-pr-card" data-promo={p.id}>
                    <PromoCard p={p} owner={owner} L={L} onBonus={() => setSaid((old) => [...old.slice(-9), p.content_txt])} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="lb-ph-bub">{NONE[owner.language] || NONE.EN}</div>
            )}
          </BotSays>
        )}
        {said.map((text, i) => (
          <span key={i} className="lb-gp-me lb-pr-said">
            {text}
          </span>
        ))}
      </div>
      <div className="lb-ph-input">Aa</div>
    </PhonePanel>
  );
}
