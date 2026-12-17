import React from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { GiftOutlined, MessageOutlined, PictureOutlined } from "@ant-design/icons";
import { AnswerThumb } from "../Keyword/Answer";

const SHOWN = 3;
const path = (p) => (p ? p.replace(/\\/g, "/") : p);

// The games a gameTime or gameSet item sends, in their send order.
const gamesOf = (item) => {
  if (item.type === "gameTime") {
    return [...(item.owner_game_time?.owner_game_schedules || [])].sort((a, b) => a.order - b.order).map((s) => s.game).filter(Boolean);
  }
  if (item.type === "gameSet") {
    return [...(item.owner_game_set?.items || [])].sort((a, b) => a.order - b.order).map((i) => i.game).filter(Boolean);
  }
  return [];
};

/**
 * What a broadcast sends, as a small picture: the first game tiles, the image, a keyword's card, the promotion
 * mark or the text in a chat bubble. Bot output, so it keeps the content's own colours.
 * `size` is the tile edge in px (40 in tables, 48 in the stat strip).
 */
export default function ContentThumb({ items, size = 40, t }) {
  const item = items?.[0];
  if (!item) return <span className="lb-bc-thumb is-empty" style={{ "--tile": `${size}px` }} aria-hidden="true" />;

  if (item.type === "text") {
    return (
      <span className="lb-bc-thumb is-text" style={{ "--tile": `${size}px` }}>
        <span className="lb-bc-bubble">{item.text_message || "—"}</span>
      </span>
    );
  }

  if (item.type === "image") {
    return (
      <span className="lb-bc-thumb" style={{ "--tile": `${size}px` }}>
        {item.img_message ? (
          <img className="lb-bc-tile" src={imgUrl(path(item.img_message))} onError={onImgError} alt={t("image")} loading="lazy" />
        ) : (
          <span className="lb-bc-tile is-mark" aria-label={t("image")}>
            <PictureOutlined />
          </span>
        )}
      </span>
    );
  }

  if (item.type === "keyword") {
    return (
      <span className="lb-bc-thumb" style={{ "--tile": `${size}px` }} title={item.keyword?.keyword}>
        {item.keyword ? (
          <AnswerThumb k={item.keyword} className="lb-bc-tile" />
        ) : (
          <span className="lb-bc-tile is-mark" aria-label={t("bc_type_keyword")}>
            <MessageOutlined />
          </span>
        )}
      </span>
    );
  }

  if (item.type === "promotion") {
    return (
      <span className="lb-bc-thumb" style={{ "--tile": `${size}px` }}>
        <span className="lb-bc-tile is-mark" aria-label={t("promotion")}>
          <GiftOutlined />
        </span>
      </span>
    );
  }

  const games = gamesOf(item);
  const more = games.length - SHOWN;
  return (
    <span className="lb-bc-thumb" style={{ "--tile": `${size}px` }}>
      {games.slice(0, SHOWN).map((g) => (
        <img key={g.id} className="lb-bc-tile" src={imgUrl(path(g.img_game))} onError={onImgError} alt={g.game_name} title={g.game_name} loading="lazy" />
      ))}
      {more > 0 && <span className="lb-bc-more num">+{more}</span>}
      {games.length === 0 && <span className="lb-bc-tile is-mark" aria-hidden="true" />}
    </span>
  );
}
