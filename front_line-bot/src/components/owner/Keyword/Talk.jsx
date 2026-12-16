import React from "react";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import copyText from "../../../ui/copyText";
import { overPlanIds } from "../../../ui/overPlan";
import flex from "../../../ui/flex/flexCard";
import { BotSays } from "../Game/parts";
import { Answer, isCard } from "./Answer";
import { findWord, KW_MAX, systemWord } from "./keywordLib";

// Trying the bot in a phone preview: what it answers, as the server does, and buttons that work.
// A log is a list of { me: text } | { k: keyword } | { sys: copy key, make: a word to add }.

export const answerTo = (list, limit, said) => {
  if (flex.hasEmoji(said)) return { sys: "kw_sys_emoji" };
  if (systemWord(said)) return { sys: systemWord(said) };
  const k = findWord(list, said);
  if (!k) return { sys: "kw_sys_none", make: flex.tidy(said).slice(0, KW_MAX).trim() };
  if (k.status !== 0) return { sys: "kw_sys_closed" };
  return overPlanIds(list, limit).includes(k.id) ? { sys: "kw_sys_over" } : { k };
};

// The buttons of a card that send a word the bot does not answer: [[word, copy key of the reason]].
export const silentWords = (k, list, limit) => {
  const out = new Map();
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (n.action?.type === "message") {
      const says = answerTo(list, limit, n.action.text);
      if (!says.k && !systemWord(n.action.text)) out.set(n.action.text, says.sys);
    }
    Object.values(n).forEach(walk);
  };
  if (isCard(k)) walk(flex.fill(k.card, k.card.vals, "send"));
  return [...out];
};

const readable = (url) => {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
};

// Handlers for the chat's box: a press on a card's button does what it would do in LINE.
export function useCardTaps(tell) {
  const { c } = useCopy();
  const tap = async (a) => {
    if (a.type === "message") return tell(a.text);
    if (a.type === "clipboard") return (await copyText(a.clipboardText)) && OpenNotification({ message: c("kw_tap_copy", { text: a.clipboardText }), type: 1 });
    return OpenNotification({ message: a.uri?.startsWith("tel:") ? c("kw_tap_tel", { text: a.uri.slice(4) }) : c("kw_tap_open", { text: readable(a.uri) }), type: 2 });
  };
  const onTap = (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    tap(JSON.parse(el.dataset.act));
  };
  return { onClick: onTap, onKeyDown: onTap };
}

// more(line): something to add under a note of the system.
export function TalkLog({ log, owner, more }) {
  const { c } = useCopy();
  return log.map((m, i) => {
    if (m.me) {
      return (
        <span key={i} className="lb-gp-me">
          {m.me}
        </span>
      );
    }
    if (m.k) {
      return (
        <BotSays key={i} owner={owner}>
          <Answer k={m.k} live />
        </BotSays>
      );
    }
    return (
      <div key={i} className="lb-kw-sys">
        {c(m.sys)}
        {more?.(m)}
      </div>
    );
  });
}
