/* eslint-disable no-control-regex, no-misleading-character-class */
// Keyword cards: a LINE Flex card made from a template and what the customer typed into it.
//
// THIS FILE EXISTS TWICE, byte for byte the same: back_line-bot/app/services/flexCard.js (builds what
// the bot sends) and front_line-bot/src/ui/flex/flexCard.js (draws the preview). Change one, copy it to
// the other; `npm run check:flex` in back_line-bot says when they differ.
//
// A card is { doc, marks, colors }:
//   doc     the Flex contents (bubble or carousel) with sample text and pictures in it
//   marks   which parts the customer fills in, by part key (see partsOf): label, max, opt ...
//   colors  which colours the customer may change, by the colour in the doc
// and `vals` is what the customer typed, by the same part keys. A customer's keyword keeps its own copy
// of the card, so changing or deleting a template never changes a card already made.

const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const str = (v) => (v == null ? "" : String(v));

/* ───── characters ─────
   LINE takes any of them; these are the ones that stop a typed keyword from matching. */
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|[‍️⃣]/gu;
// Characters nobody sees, usually pasted along from another app (line breaks and joined emoji stay).
const HIDDEN = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f­​‌‎‏‪-‮⁠-⁯ㅤ﻿￼�]|\p{Co}/gu;
const hasEmoji = (t) => str(t).search(EMOJI) >= 0;
const noEmoji = (t) => str(t).replace(EMOJI, "");
const noHidden = (t) => str(t).replace(HIDDEN, "");
// One way to write a keyword: decorative letters made plain, two เ made แ, a split ำ joined, single spaces.
const tidy = (v) =>
  noHidden(noEmoji(v))
    .replace(/[！-～\u{1d400}-\u{1d7ff}]/gu, (c) => c.normalize("NFKC"))
    .replace(/เเ/g, "แ")
    .replace(/ํ([่-๋]?)า/g, "$1ำ")
    .replace(/([่-๋])ํา/g, "$1ำ")
    .replace(/\s+/g, " ")
    .trim();
const same = (a, b) => tidy(a).toLowerCase() === tidy(b).toLowerCase();
// Words the bot already answers with something else.
const RESERVED = ["PROMOTION", "BONUSTIME"];
const isReserved = (kw) => RESERVED.includes(tidy(kw).toUpperCase());

/* ───── colours: text stays readable on whatever the customer picks ───── */
const HEX6 = /^#[0-9a-f]{6}$/i;
const solid = (c) => HEX6.test(c || "");
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const y = rgb(b);
  return "#" + rgb(a).map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const lum = (h) => {
  const [r, g, b] = rgb(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const con = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const ink = (bg) => (con("#ffffff", bg) >= con("#111111", bg) ? "#ffffff" : "#111111");

/* ───── reading a card ───── */
const BLOCKS = ["header", "hero", "body", "footer"];
const at = (o, p) => (p === "" ? o : p.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o));
const join = (a, b) => [a, b].filter((x) => x !== "").join(".");
const word = (t) => /[\p{L}\p{N}]/u.test(t || "");
const kids = (n) => (Array.isArray(n.contents) ? n.contents : []);
const texts = (n) => (n.type === "text" ? (word(n.text) ? [n] : []) : kids(n).flatMap(texts));
const walk = (n, f) => {
  f(n);
  for (const k of BLOCKS) if (n[k]) walk(n[k], f);
  kids(n).forEach((c) => walk(c, f));
};
// The shape of a part, without its texts and looks: neighbours of one shape are one repeating list.
const sig = (n) =>
  n.type === "box"
    ? `box${str(n.layout)[0]}${n.action ? "!" : ""}(${kids(n).filter((c) => c.type !== "separator").map(sig)})`
    : n.type === "bubble"
      ? `card(${BLOCKS.filter((k) => n[k]).map((k) => k + sig(n[k]))})`
      : n.type + (n.action ? "!" : "");
const tappable = (n) => n.type === "button" || (n.type === "box" && n.action && texts(n).length === 1) || (n.type === "text" && Boolean(n.action));

const scan = (n, path, out, inside) => {
  if (!n) return out;
  const add = (kind, key = path || ".") => out.push({ key, path, kind });
  if (n.type === "text" && kids(n).length) {
    n.contents.forEach((c, i) => word(c.text) && out.push({ key: join(path, "contents." + i), path: join(path, "contents." + i), kind: "text" }));
    return out;
  }
  if (tappable(n)) {
    add("button");
    return out;
  }
  if (n.type === "text") {
    if (word(n.text)) add("text");
    return out;
  }
  if (n.type === "image") {
    add("image");
    if (n.action) add("link", path + ">link");
    return out;
  }
  if (n.type === "bubble") {
    for (const k of BLOCKS) scan(n[k], join(path, k), out, inside);
    return out;
  }
  if (n.type !== "box" && n.type !== "carousel") return out;
  if (n.action) add("link", path + ">link");
  const list = kids(n).map((c, i) => [c, i]).filter(([c]) => c.type !== "separator");
  for (let a = 0; a < list.length; ) {
    const [c, i] = list[a];
    let b = a + 1;
    const can = !inside && (n.type === "carousel" || n.layout === "vertical") && ["box", "button", "bubble"].includes(c.type);
    if (can) while (b < list.length && sig(list[b][0]) === sig(c)) b++;
    const group = can && (b - a > 1 || (list.length === 1 && tappable(c)));
    const inner = group ? scan(c, "", [], true) : [];
    if (group && inner.length) {
      const idx = list.slice(a, b).map(([, k]) => k);
      const key = join(path, "#" + i);
      // 1, 2, 3 ... in front of each row: numbered by the bot, not typed.
      inner.forEach((p) => {
        if (p.kind === "text" && idx.length > 1 && idx.every((k, j) => (at(n.contents[k], p.path) || {}).text === String(j + 1))) p.kind = "number";
      });
      out.push({ key, path, kind: "repeat", idx, of: c.type === "bubble" ? "card" : tappable(c) ? "button" : "row", inner: inner.map((p) => ({ ...p, rel: p.path, key: key + "|" + p.key })) });
      a = b;
    } else {
      scan(c, join(path, "contents." + i), out, inside);
      a++;
    }
  }
  return out;
};
// The parts of a card a customer could fill in, in the order they are read: { key, path, kind } with
// kind text | image | button | link | repeat; a repeat also has idx, of (card | button | row) and inner.
const partsOf = (doc) => scan(doc, "", [], false);
const each = (parts, f) => parts.forEach((p) => {
  f(p);
  (p.inner || []).forEach((q) => f(q, p));
});
// The node a part is, or for a part of a repeat the one in its i-th item.
const nodeOf = (doc, p, rep, i = 0) => (rep ? at(at(doc, rep.path).contents[rep.idx[Math.min(i, rep.idx.length - 1)]], p.rel) : at(doc, p.path));

/* ───── buttons: a button component, a box with an action, or a text with an action ───── */
const labelOf = (n) => str(n.type === "button" ? n.action && n.action.label : n.type === "text" ? n.text : (texts(n)[0] || {}).text);
const labelNode = (n) => (n.type === "box" ? texts(n)[0] || n : n);
const setLabel = (n, v) => {
  if (n.type === "button") n.action = { ...n.action, label: v };
  else labelNode(n).text = v;
};
const readAct = (a = {}) => {
  if (a.type === "uri") return /^tel:/.test(str(a.uri)) ? { act: "tel", val: a.uri.slice(4) } : { act: "uri", val: str(a.uri).replace(/^https?:\/\//i, "") };
  if (a.type === "clipboard") return { act: "copy", val: str(a.clipboardText) };
  return { act: "msg", val: str(a.text || a.data) };
};
const encode = (s) => {
  try {
    return encodeURIComponent(s);
  } catch (e) {
    return ""; // half of an emoji
  }
};
const uriOf = (val) => "https://" + str(val).trim().replace(/^(?:https?:)?\/\//i, "").replace(/[^\x21-\x7e]+/g, encode);
const makeAct = (b, label) => {
  const v = str(b.val).trim();
  const base =
    b.act === "uri" ? { type: "uri", uri: uriOf(v) }
    : b.act === "tel" ? { type: "uri", uri: "tel:" + v.replace(/[^\d+]/g, "") }
    : b.act === "copy" ? { type: "clipboard", clipboardText: v }
    : { type: "message", text: v };
  return label ? { ...base, label } : base;
};
const sampleOf = (n, kind) => (kind === "text" || kind === "number" ? str(n.text) : kind === "image" ? str(n.url) : kind === "link" ? readAct(n.action).val : labelOf(n));

/* ───── first guess at the marks, so a pasted card is usable at once ───── */
const ACT_MAX = { uri: 900, msg: 300, copy: 1000, tel: 15 };
const TEXT_SIZE = { xxs: 11, xs: 13, sm: 14, md: 16, lg: 19, xl: 22, xxl: 29, "3xl": 34, "4xl": 48, "5xl": 74 };
const px = (v) => TEXT_SIZE[v || "md"] || parseInt(v, 10) || 16;
// A picture may take the customer's own proportions unless its place in the card is a fixed size.
const freeRatio = (root, path, n) => {
  if (str(n.aspectMode) !== "cover" || n.size !== "full") return false;
  for (let p = path; p !== ""; ) {
    p = p.split(".").slice(0, /contents\.\d+$/.test(p) ? -2 : -1).join(".");
    const box = at(root, p);
    if (box && box.type === "box" && (box.width || box.height || box.layout !== "vertical")) return false;
  }
  return true;
};
const guess = (doc, old = {}) => {
  const marks = {};
  const seen = {};
  let titled = false;
  const name = (l) => {
    seen[l] = (seen[l] || 0) + 1;
    return seen[l] > 1 ? `${l} ${seen[l]}` : l;
  };
  each(partsOf(doc), (p, rep) => {
    if (p.kind === "number") return;
    if (old[p.key] && old[p.key].kind === p.kind) {
      marks[p.key] = old[p.key];
      return;
    }
    const m = { kind: p.kind, on: true, opt: false, max: 30, label: "" };
    if (p.kind === "repeat") {
      Object.assign(m, { label: name({ card: "การ์ด", button: "ปุ่ม", row: "รายการ" }[p.of]), many: p.idx.length > 1, min: 1, max: { card: 10, button: Math.max(4, p.idx.length), row: 10 }[p.of] });
      marks[p.key] = m;
      return;
    }
    const n = nodeOf(doc, p, rep);
    if (p.kind === "text") {
      const len = [...str(n.text)].length;
      if (rep) {
        const i = rep.inner.filter((q) => q.kind === "text").indexOf(p);
        const cards = rep.of === "card";
        m.label = (cards ? (i ? "รายละเอียด" : "หัวข้อ") : i ? "ข้อมูล" : "รายการ") + (i > 1 ? " " + i : "");
        m.max = cards && i ? 160 : 60;
        m.opt = cards && i > 0;
      } else if ((n.weight === "bold" || px(n.size) > 16) && !titled) {
        titled = true;
        m.label = name("หัวข้อ");
        m.max = 60;
      } else {
        m.label = name(len > 18 || n.wrap ? "รายละเอียด" : "ข้อความสั้น");
        m.max = n.wrap ? Math.max(120, Math.ceil(len / 50) * 100) : 40;
        m.opt = true;
      }
      m.max = Math.min(500, m.max);
    } else if (p.kind === "image") {
      m.label = rep ? "รูป" : name("รูป");
      m.ratio = rep ? freeRatio(at(doc, rep.path).contents[rep.idx[0]], p.rel, n) : freeRatio(doc, p.path, n);
    } else if (p.kind === "button") m.label = rep ? "ปุ่ม" : name("ปุ่ม");
    else {
      m.label = rep ? "ลิงก์ของรูป" : name("ลิงก์ของรูป");
      m.opt = true;
    }
    marks[p.key] = m;
  });
  return marks;
};

/* ───── colours in a card ───── */
const BTN = { primary: "#17c950", secondary: "#dcdfe5" };
const colorsOf = (doc) => {
  const m = new Map();
  const add = (c, btn) => {
    if (!solid(c)) return;
    const hex = c.toLowerCase();
    const x = m.get(hex) || { hex, btn: false, fill: false };
    if (btn) x.btn = true;
    else x.fill = true;
    m.set(hex, x);
  };
  walk(doc, (n) => {
    if (n.type === "box") add(n.backgroundColor, Boolean(n.action));
    if (n.type === "button" && BTN[n.style]) add(n.color || BTN[n.style], true);
    if (n.type === "bubble") for (const k of BLOCKS) if (n.styles && n.styles[k]) add(n.styles[k].backgroundColor, false);
  });
  return [...m.values()];
};
const guessColors = (doc, old = {}) => {
  let fills = 0;
  let btns = 0;
  return Object.fromEntries(
    colorsOf(doc).map((c) => {
      if (old[c.hex]) return [c.hex, old[c.hex]];
      if (c.btn) {
        btns++;
        const both = c.fill && !fills;
        if (c.fill) fills++;
        return [c.hex, { on: btns === 1, label: both ? "สีหลัก" : btns > 1 ? `ปุ่ม ${btns}` : "ปุ่ม", btn: true }];
      }
      fills++;
      return [c.hex, { on: fills === 1, label: fills > 1 ? `พื้นส่วนที่ ${fills}` : "พื้นการ์ด", btn: false }];
    })
  );
};
const over = (c, bg) => (c.length === 9 ? mix(bg, c.slice(0, 7), parseInt(c.slice(7), 16) / 255) : c);
// Swaps colours in the doc ({ "#old": "#new" }) and turns the texts on them light or dark to match.
const paint = (doc, to = {}) => {
  if (!Object.keys(to).some((k) => to[k] && to[k] !== k)) return doc;
  const swap = (c) => (c && to[c.toLowerCase()]) || c;
  const go = (n, was, now) => {
    const flip = (c) => {
      if (was === now || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c || "")) return c;
      const before = con(over(c, was), was);
      const after = con(over(c, now), now);
      return after < 3 && before >= after ? (before < 11 ? mix(now, ink(now), 0.74) : ink(now)) : c;
    };
    if (n.type === "box" && n.backgroundColor) {
      const c = n.backgroundColor;
      const [w0, n0] = [was, now];
      if (/^#[0-9a-f]{8}$/i.test(c)) {
        const d = was === now || ink(was) === ink(now) ? c : ink(now) + c.slice(7);
        was = over(c, w0);
        now = over(d, n0);
        n.backgroundColor = d;
      } else if (solid(c)) {
        n.backgroundColor = swap(c);
        was = c;
        now = n.backgroundColor;
        // A button that lands on its own colour keeps an edge.
        if (con(was, w0) >= 1.5 && con(now, n0) < 1.5 && !n.borderWidth) Object.assign(n, { borderWidth: "1px", borderColor: mix(n0, ink(n0), 0.2) });
      }
    }
    if (solid(n.borderColor) && ink(was) !== ink(now)) n.borderColor = mix(now, ink(now), 0.2);
    if ((n.type === "text" || n.type === "span") && was !== now) n.color = flip(n.color || "#444444");
    if (n.type === "separator" && n.color && ink(was) !== ink(now)) n.color = mix(now, ink(now), 0.2);
    if (n.type === "button") {
      const c = n.color || BTN[n.style];
      if (!BTN[n.style]) n.color = was !== now ? flip(n.color || "#42659a") : n.color;
      else if (swap(c) !== c) {
        n.color = swap(c);
        n.style = ink(n.color) === "#ffffff" ? "primary" : "secondary";
      }
      if (n.color === undefined) delete n.color;
    }
    for (const k of BLOCKS) {
      if (!n[k]) continue;
      const b = n.styles && n.styles[k] && n.styles[k].backgroundColor;
      if (b) n.styles[k].backgroundColor = swap(b);
      go(n[k], solid(b) ? b : "#ffffff", solid(b) ? swap(b) : "#ffffff");
    }
    kids(n).forEach((c) => go(c, was, now));
  };
  go(doc, "#ffffff", "#ffffff");
  return doc;
};

/* ───── a card and what was typed -> the Flex contents ───── */
const isEmpty = (kind, v) =>
  kind === "image" ? !(v && v.src) : kind === "button" ? !(v && (str(v.label).trim() || str(v.val).trim())) : !str(v).trim();
const ratioOf = (v, pick) => (pick === "fit" ? `${v.w || 1}:${Math.min(v.h || 1, (v.w || 1) * 3)}` : pick);
const prune = (n) => {
  if (n.type === "box" && n._cut && !kids(n).length) n._gone = 1;
  for (const k of BLOCKS) {
    if (!n[k]) continue;
    prune(n[k]);
    if (n[k]._gone) delete n[k];
  }
  if (!kids(n).length) return; // a box drawn empty on purpose (a bar, a dot) stays
  n.contents.forEach(prune);
  n.contents = n.contents.filter((c) => !c._gone);
  // One that lost everything in it leaves too, with its colour and padding.
  if (!n.contents.some((c) => !["separator", "spacer", "filler"].includes(c.type))) n._gone = 1;
};
// mode "send": what the bot sends, empty parts left out. "ghost": the editor's preview, empty parts
// shown as faded samples. "demo": the template as it is, with its samples.
// Keys starting with _ are notes for the preview (_f which part, _g faded, _none no picture yet).
const fill = (card, vals = {}, mode = "send") => {
  const v0 = vals || {};
  const marks = card.marks || {};
  const doc = copy(card.doc);
  const parts = partsOf(card.doc);
  const apply = (n, p, v, i, rep, ref) => {
    const m = marks[p.key] || {};
    if (p.kind === "number") {
      n.text = String(i + 1);
      return;
    }
    const live = m.on && (!rep || (marks[rep.key] || {}).on);
    if (!(n._f && p.kind === "link")) Object.assign(n, { _f: p.key, _r: ref });
    if (p.kind === "button" && m.from && !live) {
      const src = parts.find((q) => q.key === m.from);
      const typed = str(v0[m.from]).trim();
      if (src && (typed || mode !== "send")) {
        const c = typed || str(at(card.doc, src.path).text);
        n.action = { type: "clipboard", clipboardText: /^[\d\s-]+$/.test(c) ? c.replace(/\D/g, "") : c, ...(n.action && n.action.label ? { label: n.action.label } : {}) };
      } else if (src) n._gone = 1;
      return;
    }
    if (!live || mode === "demo") return;
    const bare = isEmpty(p.kind, v);
    if (bare && mode === "send") {
      if (p.kind === "link") delete n.action;
      else n._gone = 1;
      return;
    }
    if (p.kind === "text") {
      if (bare) n._g = 1;
      else n.text = str(v).trim();
    } else if (p.kind === "image") {
      if (bare) n._none = 1;
      else {
        n.url = v.src;
        if (m.ratio) {
          const pick = (v0.ratio || {})[p.key] || (rep ? null : "fit");
          if (pick) n.aspectRatio = ratioOf(v, pick);
        }
      }
    } else if (p.kind === "button") {
      const label = str(v && v.label).trim();
      if (label) setLabel(n, label);
      else labelNode(n)._g = 1;
      if (!bare) n.action = makeAct({ act: v.act || readAct(n.action).act, val: str(v.val).trim() || (v.act === "msg" ? label : "") }, n.type === "button" ? label || labelOf(n) : "");
    } else if (!bare) n.action = makeAct({ act: "uri", val: v }, n.action && n.action.label);
  };
  for (const p of parts) if (p.kind !== "repeat") apply(at(doc, p.path), p, v0[p.key], 0, null, p.key);
  // Last group first, so the positions of the earlier ones stay true.
  for (const p of parts.filter((q) => q.kind === "repeat").reverse()) {
    const box = at(doc, p.path);
    const m = marks[p.key] || {};
    const list = m.on && mode !== "demo" ? v0[p.key] || [] : null;
    const count = list && m.many ? list.length : p.idx.length;
    let from = p.idx[0];
    if (box.contents[from - 1] && box.contents[from - 1].type === "separator") from--;
    const chunks = p.idx.map((k, i) => box.contents.slice(i ? p.idx[i - 1] + 1 : from, k + 1));
    const made = [];
    for (let i = 0; i < count; i++) {
      const chunk = copy(chunks[Math.min(i, chunks.length - 1)]);
      const node = chunk[chunk.length - 1];
      for (const q of p.inner) {
        const x = at(node, q.rel);
        if (x) apply(x, q, list && list[i] ? list[i][q.key] : undefined, i, p, `${p.key}@${i}@${q.key}`);
      }
      // A row whose every typed part is empty leaves with its divider.
      const typedParts = p.inner.filter((q) => (marks[q.key] || {}).on && q.kind !== "number");
      if (list && mode === "send" && typedParts.length && typedParts.every((q) => isEmpty(q.kind, (list[i] || {})[q.key]))) continue;
      made.push(...chunk);
    }
    box.contents.splice(from, p.idx[p.idx.length - 1] + 1 - from, ...made);
    if (!made.length) box._cut = 1;
  }
  prune(doc);
  return paint(doc, v0.colors || {});
};
// The card without preview notes; `url` turns a stored picture path into an address.
const strip = (n, url = (u) => u) =>
  Array.isArray(n) ? n.map((x) => strip(x, url))
  : n && typeof n === "object" ? Object.fromEntries(Object.entries(n).filter(([k]) => k[0] !== "_").map(([k, v]) => [k, (k === "url" || k === "previewUrl") && typeof v === "string" ? url(v) : strip(v, url)]))
  : n;

/* ───── what a customer may type ───── */
// Only known parts, trimmed to their limits. Pictures must be { src, w, h } and pass `okImage`.
const cleanVals = (card, raw = {}, okImage = () => true) => {
  const marks = card.marks || {};
  const r = raw && typeof raw === "object" ? raw : {};
  const num = (x) => Math.min(20000, Math.max(1, Math.round(Number(x)) || 1));
  const one = (p, v) => {
    const m = marks[p.key];
    if (!m || !m.on) return undefined;
    if (p.kind === "text") return noHidden(v).slice(0, m.max || 500);
    if (p.kind === "link") return noHidden(v).trim().replace(/^(?:https?:)?\/\//i, "").slice(0, ACT_MAX.uri);
    if (p.kind === "image") return v && typeof v.src === "string" && v.src && okImage(v.src) ? { src: v.src, w: num(v.w), h: num(v.h) } : null;
    const act = ACT_MAX[v && v.act] ? v.act : "uri";
    const val = noHidden(v && v.val);
    return { label: noHidden(v && v.label).slice(0, m.max || 30), act, val: (act === "uri" ? val.trim().replace(/^(?:https?:)?\/\//i, "") : val).slice(0, ACT_MAX[act]) };
  };
  const out = {};
  for (const p of partsOf(card.doc)) {
    const m = marks[p.key];
    if (!m || !m.on) continue;
    if (p.kind !== "repeat") {
      out[p.key] = one(p, r[p.key]);
      continue;
    }
    const list = Array.isArray(r[p.key]) ? r[p.key] : [];
    const n = m.many ? Math.min(Math.max(list.length, m.min || 0), m.max || 10) : p.idx.length;
    out[p.key] = Array.from({ length: n }, (_, i) =>
      Object.fromEntries(p.inner.filter((q) => q.kind !== "number" && (marks[q.key] || {}).on).map((q) => [q.key, one(q, (list[i] || {})[q.key])]))
    );
  }
  out.colors = Object.fromEntries(Object.entries(r.colors || {}).filter(([k, v]) => (card.colors || {})[k] && card.colors[k].on && solid(v)).map(([k, v]) => [k, v.toLowerCase()]));
  out.ratio = Object.fromEntries(Object.entries(r.ratio || {}).filter(([k, v]) => marks[k] && marks[k].ratio && ["fit", "1:1", "16:9"].includes(v)));
  return out;
};

// What is missing or wrong, by the place it was typed: "<key>" or "<group>@<i>@<key>", and for a button
// its ":label" or ":val". Codes, so each language can say it its own way.
const check = (card, vals = {}) => {
  const marks = card.marks || {};
  const e = {};
  const link = (v) => (!v ? "need_link" : !/^[^\s/]+\.[^\s/]{2,}([/?#]\S*)?$/.test(v) || uriOf(v).length > 1000 ? "bad_link" : null);
  const one = (p, v, ref) => {
    const m = marks[p.key];
    if (!m || !m.on || p.kind === "number") return;
    if (isEmpty(p.kind, v)) {
      if (!m.opt) e[p.kind === "button" ? ref + ":label" : ref] = { text: "need_text", image: "need_image", button: "need_label", link: "need_link" }[p.kind];
      if (!m.opt && p.kind === "button") e[ref + ":val"] = { uri: "need_link", msg: "need_msg", copy: "need_copy", tel: "bad_tel" }[(v && v.act) || "uri"];
      return;
    }
    if (p.kind === "link") {
      const x = link(str(v).trim());
      if (x) e[ref] = x;
    }
    if (p.kind !== "button") return;
    const val = str(v.val).trim();
    if (!str(v.label).trim()) e[ref + ":label"] = "need_label";
    const x =
      v.act === "uri" ? link(val)
      : v.act === "msg" ? (val ? null : "need_msg")
      : v.act === "copy" ? (val ? null : "need_copy")
      : val.replace(/\D/g, "").length < 9 ? "bad_tel" : null;
    if (x) e[ref + ":val"] = x;
  };
  for (const p of partsOf(card.doc)) {
    if (p.kind !== "repeat") one(p, vals[p.key], p.key);
    else if ((marks[p.key] || {}).on) (vals[p.key] || []).forEach((item, i) => p.inner.forEach((q) => one(q, (item || {})[q.key], `${p.key}@${i}@${q.key}`)));
  }
  return e;
};

// An empty form for a card: how many rows it starts with, and the shop's own colour where asked for.
const startVals = (card, theme) => {
  const marks = card.marks || {};
  const out = { colors: {}, ratio: {} };
  const bare = (p, rep, i) => (p.kind === "button" ? { label: "", act: readAct(nodeOf(card.doc, p, rep, i).action).act, val: "" } : p.kind === "image" ? null : "");
  for (const p of partsOf(card.doc)) {
    const m = marks[p.key];
    if (!m || !m.on) continue;
    if (p.kind !== "repeat") {
      out[p.key] = bare(p);
      continue;
    }
    const n = m.many ? Math.min(m.max, Math.max(m.min || 0, m.start == null ? Math.min(3, p.idx.length) : m.start)) : p.idx.length;
    out[p.key] = Array.from({ length: n }, (_, i) => Object.fromEntries(p.inner.filter((q) => q.kind !== "number" && (marks[q.key] || {}).on).map((q) => [q.key, bare(q, p, i)])));
  }
  for (const [h, c] of Object.entries(card.colors || {})) if (c.on && c.theme && solid(theme)) out.colors[h] = theme.toLowerCase();
  return out;
};
const blankItem = (card, p, i) =>
  Object.fromEntries(p.inner.filter((q) => q.kind !== "number" && (card.marks[q.key] || {}).on).map((q) => [q.key, q.kind === "button" ? { label: "", act: readAct(nodeOf(card.doc, q, p, i).action).act, val: "" } : q.kind === "image" ? null : ""]));

// Another template, the same answers: what was typed moves to the part with the same name and kind.
const carry = (from, vals, to, theme) => {
  const out = startVals(to, theme);
  const mark = (c, p) => (c.marks || {})[p.key] || {};
  const left = partsOf(from.doc).filter((p) => mark(from, p).on);
  const twin = (p, list, test) => {
    const i = list.findIndex((q) => q.kind === p.kind && test(q));
    return i < 0 ? null : list.splice(i, 1)[0];
  };
  for (const p of partsOf(to.doc)) {
    const m = mark(to, p);
    if (!m.on) continue;
    const q = twin(p, left, (x) => mark(from, x).label === m.label && x.of === p.of);
    if (!q) continue;
    if (p.kind !== "repeat") {
      if (!isEmpty(p.kind, vals[q.key])) out[p.key] = copy(vals[q.key]);
      continue;
    }
    const list = (vals[q.key] || []).filter((it) => q.inner.some((x) => !isEmpty(x.kind, (it || {})[x.key])));
    if (!list.length) continue;
    const pool = q.inner.filter((x) => mark(from, x).on);
    const pairs = p.inner.map((x) => [x, twin(x, pool, (y) => mark(from, y).label === mark(to, x).label)]);
    const n = m.many ? Math.min(m.max, Math.max(m.min || 0, list.length)) : p.idx.length;
    out[p.key] = Array.from({ length: n }, (_, i) => {
      const item = blankItem(to, p, i);
      for (const [x, y] of pairs) if (y && x.key in item && list[i] && list[i][y.key] != null) item[x.key] = copy(list[i][y.key]);
      return item;
    });
  }
  const colors = (c) => colorsOf(c.doc).filter((x) => ((c.colors || {})[x.hex] || {}).on).map((x) => ({ hex: x.hex, label: c.colors[x.hex].label }));
  const had = colors(from);
  for (const c of colors(to)) {
    const q = had.find((x) => x.label === c.label);
    if (q) out.colors[c.hex] = (vals.colors || {})[q.hex] || q.hex;
  }
  return out;
};

/* ───── the notification text ───── */
const oneLine = (s) => noHidden(str(s).replace(/\s+/g, " ")).trim();
// What the card is about, when the customer did not write a notification text: its first typed text.
const autoAlt = (card, vals = {}) => {
  const marks = card.marks || {};
  for (const p of partsOf(card.doc)) {
    if (!(marks[p.key] || {}).on) continue;
    const list = p.kind === "repeat" ? (vals[p.key] || []).flatMap((it) => p.inner.filter((q) => q.kind === "text").map((q) => (it || {})[q.key])) : p.kind === "text" ? [vals[p.key]] : [];
    const hit = list.map(oneLine).find(Boolean);
    if (hit) return hit;
  }
  return "";
};

/* ───── is it a card LINE would take? Codes for the admin's editor ───── */
const KNOWN = ["bubble", "carousel", "box", "text", "span", "image", "button", "separator", "icon", "filler", "spacer", "video"];
const size = (v) => new TextEncoder().encode(JSON.stringify(strip(v))).length;
// A public https picture, one uploaded here, or one about to be (the preview's own, or in a form).
const GOOD_URL = /^(https:\/\/|app\/images\/|sample:|upload:|blob:)/i;
const vet = (doc) => {
  const out = new Map();
  const add = (code, p = {}) => out.set(code + JSON.stringify(p), { code, ...p });
  const cards = doc.type === "carousel" ? kids(doc) : [doc];
  if (!cards.length) add("no_cards");
  if (cards.length > 12) add("many_cards", { n: cards.length });
  cards.forEach((c, i) => {
    const n = cards.length > 1 ? i + 1 : 0;
    if (!c || c.type !== "bubble") return add("not_bubble", { n });
    if (!BLOCKS.some((k) => c[k])) add("empty_card", { n });
    if (size(c) > 30 * 1024) add("big_card", { n });
    return walk(c, (x) => {
      if (!x || !KNOWN.includes(x.type)) return add("unknown", { v: str(x && x.type) });
      if (x.type === "box" && (!["vertical", "horizontal", "baseline"].includes(x.layout) || !Array.isArray(x.contents))) add("bad_box");
      if (x.type === "text" && !kids(x).length && !str(x.text)) add("empty_text");
      if (x.type === "button" && !(x.action && x.action.label)) add("no_label");
      if ((x.type === "image" || x.type === "icon") && !x.url) add("no_url");
      if ((x.type === "image" || x.type === "icon") && x.url && !GOOD_URL.test(x.url)) add("not_https");
      return undefined;
    });
  });
  if (!out.size && size(doc) > 50 * 1024) add("big_all");
  return [...out.values()];
};
// Text pasted by the admin: the Flex contents, a whole flex message, or a messages list.
const read = (src) => {
  if (!str(src).trim()) return { err: [{ code: "none" }] };
  let j;
  try {
    j = JSON.parse(src);
  } catch (x) {
    const p = /position (\d+)/.exec(x.message);
    const end = /end of JSON/.test(x.message) || (p && Number(p[1]) >= src.trimEnd().length);
    return { err: [end ? { code: "cut_short" } : { code: "bad_json", line: p ? src.slice(0, Number(p[1])).split("\n").length : 0 }] };
  }
  if (j && j.messages) j = j.messages;
  if (Array.isArray(j)) j = j.find((m) => m && m.type === "flex") || j[0];
  if (j && j.type === "flex") j = j.contents;
  if (!j || !["bubble", "carousel"].includes(j.type)) return { err: [{ code: "not_flex" }] };
  const err = vet(j);
  return err.length ? { err } : { doc: strip(j) };
};

// A template before it is saved: something to fill in, names on every field, and nothing unfinished in a
// part the customer cannot change, as it is sent as it is: a sample picture, a button that does nothing.
const checkTemplate = (card) => {
  const e = {};
  const marks = card.marks || {};
  let n = 0;
  each(partsOf(card.doc), (p, rep) => {
    const m = marks[p.key];
    const live = m && m.on && (!rep || (marks[rep.key] || {}).on);
    if (p.kind === "image" && !live) {
      const nodes = rep ? rep.idx.map((_, i) => nodeOf(card.doc, p, rep, i)) : [nodeOf(card.doc, p)];
      if (nodes.some((x) => isSample(x.url))) e[p.key] = "sample_image";
    }
    if ((p.kind === "button" || p.kind === "link") && !live && !(m && m.from)) {
      const nodes = rep ? rep.idx.map((_, i) => nodeOf(card.doc, p, rep, i)) : [nodeOf(card.doc, p)];
      if (nodes.some((x) => ["uri", "message", "clipboard"].includes((x.action || {}).type) && !readAct(x.action).val.trim())) e[p.key] = "need_val";
    }
    if (!live) return;
    if (p.kind !== "repeat") n++;
    if (!str(m.label).trim()) e[p.key] = "need_name";
  });
  if (!n) e.parts = "no_parts";
  return e;
};
// Pictures that come with the starter templates ("sample:shop.svg"), only ever shown in the panel.
const isSample = (url) => /^sample:/.test(str(url));
const isStored = (url) => /^app\/images\//.test(str(url));
// Every stored picture a card or its answers use.
const imagesIn = (...list) => {
  const out = new Set();
  const go = (v) => {
    if (typeof v === "string") {
      if (isStored(v)) out.add(v);
    } else if (v && typeof v === "object") Object.values(v).forEach(go);
  };
  list.forEach(go);
  return [...out];
};

module.exports = {
  tidy, same, hasEmoji, noEmoji, noHidden, RESERVED, isReserved,
  mix, ink, con, solid,
  BLOCKS, at, join, kids, walk, partsOf, each, nodeOf, labelOf, setLabel, readAct, makeAct, sampleOf,
  guess, colorsOf, guessColors, paint, fill, strip,
  ACT_MAX, isEmpty, cleanVals, check, startVals, blankItem, carry, autoAlt, oneLine,
  vet, read, checkTemplate, isSample, isStored, imagesIn,
};
