import flex from "./flexCard";

// What the customer typed into a card, while it is on screen. Rows of a repeating part carry `_id`, so
// each keeps its own fields when moved; it is never sent.
let last = 0;
export const withId = (item) => ({ ...item, _id: item?._id || ++last });
export const withIds = (card, vals) => {
  const out = { ...vals };
  for (const p of flex.partsOf(card.doc)) if (p.kind === "repeat" && Array.isArray(out[p.key])) out[p.key] = out[p.key].map(withId);
  return out;
};
export const asText = (x) => JSON.stringify(x, (k, v) => (k === "_id" ? undefined : v));

// The start of the form for a card design.
export const freshVals = (card, theme) => withIds(card, flex.startVals(card, theme));

const bareOne = (v) => !v || (typeof v === "object" ? !v.src && !v.label && !v.val : !String(v).trim());
const bare = (v) => (Array.isArray(v) ? v.every((it) => Object.entries(it || {}).every(([k, x]) => k === "_id" || bareOne(x))) : bareOne(v));

// Another design: what was typed goes along, and what this design held before (`had`) fills the rest.
export const switchCard = (from, to, theme, had) => {
  if (!from) return had || freshVals(to, theme);
  const out = flex.carry(from, from.vals, to, theme);
  for (const [k, v] of Object.entries(had || {})) if (k !== "colors" && (k === "ratio" || bare(out[k]))) out[k] = v;
  return withIds(to, out);
};

// New pictures are blob: addresses on screen. A request names them upload:0, upload:1 ... and carries
// the files as img_0, img_1 ... Returns what to send: plain JSON, or a form when there are pictures.
export const packUploads = (data, files) => {
  const list = [];
  const text = JSON.stringify(data, (k, v) => {
    if (k === "_id") return undefined;
    if (typeof v !== "string" || !files.has(v)) return v;
    if (!list.includes(v)) list.push(v);
    return `upload:${list.indexOf(v)}`;
  });
  if (!list.length) return { body: JSON.parse(text), multipart: false };
  const body = new FormData();
  body.append("data", text);
  list.forEach((u, i) => body.append(`img_${i}`, files.get(u)));
  return { body, multipart: true };
};
