import Swal from "sweetalert2";
import dayjs from "dayjs";
import flex from "../../../ui/flex/flexCard";
import { fmtDate } from "../../../ui/format";

export const KW_MAX = 50;
export const TEXT_MAX = 500;
export const ALT_MAX = 60;

// Words the bot answers with the customer's other content.
export const SYSTEM = { PROMOTION: "kw_sys_promo", BONUSTIME: "kw_sys_bonus" };
export const systemWord = (text) => SYSTEM[flex.tidy(text).toUpperCase()];

// As the server matches it: a message with an emoji in it gets no answer.
export const findWord = (list, text) => (text.trim() && !flex.hasEmoji(text) ? list.find((k) => flex.same(k.keyword, text)) : undefined);

// When a waiting broadcast goes out, and the broadcasts of one keyword in a sentence: one by its time,
// more by their number.
export const castWhen = (c, lang, b) => {
  const time = dayjs(b.scheduled_at).format("HH:mm");
  return b.repeat_mode === "daily" ? c("kw_when_daily", { time }) : c("kw_when_once", { day: fmtDate(b.scheduled_at, lang), time });
};
export const castsText = (c, lang, list, one, many) => (list.length === 1 ? c(one, { when: castWhen(c, lang, list[0]) }) : c(many, { n: list.length }));

export const ask = (options) =>
  Swal.fire({ icon: "warning", showCancelButton: true, cancelButtonColor: "#5b6b81", confirmButtonColor: "#0e1a2b", ...options }).then((r) => r.isConfirmed);
