import React, { useMemo } from "react";
import { CardThumb, FlexView, TextThumb } from "../../../ui/flex/FlexView";
import flex from "../../../ui/flex/flexCard";

// What the bot answers to a keyword: in the chat, and as a small picture.
export const isCard = (k) => k?.type === "card" && !!k.card;

export const Answer = React.memo(function Answer({ k, live }) {
  const contents = useMemo(() => (isCard(k) ? flex.fill(k.card, k.card.vals, "send") : null), [k]);
  return contents ? <FlexView contents={contents} live={live} /> : <div className="lb-ph-bub">{k.content}</div>;
});

export const AnswerThumb = ({ k, className }) =>
  isCard(k) ? <CardThumb className={className} card={k.card} vals={k.card.vals} mode="send" /> : <TextThumb className={className} text={k.content} />;

// A card design with its samples, in the shop's colours.
export function Design({ t, theme }) {
  const vals = useMemo(() => ({ colors: flex.startVals(t.card, theme).colors }), [t.card, theme]);
  return <CardThumb card={t.card} vals={vals} mode="demo" />;
}
