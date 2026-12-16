import React, { useLayoutEffect, useMemo, useRef } from "react";
import { PictureOutlined } from "@ant-design/icons";
import config from "../../config/configapi";
import flex from "./flexCard";
import "./flex.css";

// LINE Flex JSON drawn on screen. The sizes are the ones LINE's own Flex Message Simulator uses.
// Notes from flexCard.fill: _f which part a node is (data-f), _r the exact field (data-r), _g faded
// sample, _none a picture not chosen yet.

const SP = { none: 0, xs: 2, sm: 4, md: 8, lg: 12, xl: 16, xxl: 20 };
const TS = { xxs: 11, xs: 13, sm: 14, md: 16, lg: 19, xl: 22, xxl: 29, "3xl": 34, "4xl": 48, "5xl": 74 };
const IS = { xxs: 40, xs: 60, sm: 80, md: 100, lg: 120, xl: 140, xxl: 160, "3xl": 180, "4xl": 200, "5xl": 220 };
const BW = { none: 0, light: 0.5, normal: 1, medium: 2, "semi-bold": 3, bold: 4 };
const WIDE = { nano: 120, micro: 160, deca: 220, hecto: 241, kilo: 260, mega: 300, giga: 500 };
const ROUND = { mega: 17, giga: 5 };
const PAD = { nano: "10px", micro: "10px", deca: "11px 14px 13px", hecto: "11px 14px 13px", kilo: "13px", mega: "19px 20px 20px", giga: "19px 20px 20px" };
const BTN = { primary: "#17c950", secondary: "#dcdfe5" };

const sp = (v) => SP[v] ?? v;
const ts = (v) => TS[v || "md"] ?? v;
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));

// Where a picture named in a card is: one uploaded to the server, a starter sample, or any address.
export const cardUrl = (u) =>
  flex.isStored(u) ? `${config.API_SERVER}${u}` : flex.isSample(u) ? `${process.env.PUBLIC_URL || ""}/card-samples/${u.slice(7)}` : u;

const place = (n, dir, gap) => {
  const row = dir === "horizontal" || dir === "baseline";
  const abs = n.position === "absolute";
  const s = {};
  const m = sp(n.margin ?? gap);
  if (abs) s.position = "absolute";
  else if (m && m !== "0px") s[row ? "marginLeft" : "marginTop"] = m;
  for (const [k, side] of [["offsetTop", "top"], ["offsetBottom", "bottom"], ["offsetStart", "left"], ["offsetEnd", "right"]]) {
    if (!n[k]) continue;
    s[side] = sp(n[k]);
    if (!abs) s.position = "relative";
  }
  if (!abs) {
    const still = n.width || n.flex === 0 || n.type === "icon" || n.type === "separator";
    if (!row) s.flex = `${n.flex ?? 0} 0 auto`;
    else if (still) s.flex = "0 0 auto";
    else Object.assign(s, { flex: `${n.flex ?? 1} 0 0`, width: 0 });
  }
  return s;
};
const face = (t) =>
  clean({
    fontSize: t.size || t.type === "text" ? ts(t.size) : null,
    color: t.color,
    fontWeight: t.weight ? (t.weight === "bold" ? 700 : 400) : null,
    fontStyle: t.style === "italic" ? "italic" : null,
    textDecoration: t.decoration && t.decoration !== "none" ? t.decoration : null,
  });
const justify = { bottom: "flex-end", center: "center" };

function Node({ n, dir, gap, pad, grow, live }) {
  const s = place(n, dir, gap);
  const row = dir === "horizontal" || dir === "baseline";
  const tag = {
    ...(n._f ? { "data-f": n._f, "data-r": n._r } : {}),
    ...(n.action ? { "data-act": JSON.stringify(n.action), ...(live ? { role: "button", tabIndex: 0 } : {}) } : {}),
  };
  switch (n.type) {
    case "separator":
      return <div style={{ ...s, ...(row ? { width: 1, marginRight: -1, alignSelf: "stretch" } : { height: 1, marginBottom: -1 }), background: n.color || "#d4d6da" }} />;
    case "filler":
      return <div style={{ flex: "1 0 0" }} />;
    case "spacer":
      return <div style={{ height: sp(n.size || "md") }} />;
    case "icon":
      return <img alt="" src={cardUrl(n.url)} style={{ ...s, height: ts(n.size), aspectRatio: String(n.aspectRatio || "1:1").replace(":", "/"), objectFit: "contain" }} />;
    case "image":
    case "video": {
      const im = n.type === "video" ? { ...n, url: n.previewUrl, size: "full", aspectMode: "cover" } : n;
      const width = im.size === "full" ? "100%" : IS[im.size || "md"] ?? im.size;
      return (
        <div {...tag} style={{ ...s, display: "flex", flexDirection: "column", alignItems: { start: "flex-start", end: "flex-end" }[n.align] || "center", justifyContent: justify[n.gravity] || "flex-start", overflow: "hidden" }}>
          <div className={n._none ? "lb-fx-none" : undefined} style={{ width, maxWidth: "100%", aspectRatio: String(n.aspectRatio || "1:1").replace(":", "/"), background: n._none ? undefined : n.backgroundColor }}>
            {n._none ? <PictureOutlined /> : <img alt="" src={cardUrl(im.url)} style={{ display: "block", width: "100%", height: "100%", objectFit: im.aspectMode === "cover" ? "cover" : "contain" }} />}
          </div>
        </div>
      );
    }
    case "button": {
      const st = n.style || "link";
      const fill = BTN[st];
      return (
        <div {...tag} className={n._g ? "lb-fx-ghost" : undefined} style={{ ...s, display: "flex", flexDirection: "column", justifyContent: justify[n.gravity] || "flex-start" }}>
          <div className="lb-fx-btn" style={{ height: n.height === "sm" ? 40 : 52, background: fill ? n.color || fill : "none", color: st === "link" ? n.color || "#42659a" : st === "primary" ? "#fff" : "#111" }}>
            <span>{n.action?.label}</span>
          </div>
        </div>
      );
    }
    case "text": {
      const inner = Array.isArray(n.contents) && n.contents.length
        ? n.contents.map((c, i) => (
            <span key={i} style={face(c)} className={c._g ? "lb-fx-ghost" : undefined} {...(c._f ? { "data-f": c._f, "data-r": c._r } : {})}>
              {c.text}
            </span>
          ))
        : n.text;
      const style = {
        ...s,
        color: "#444",
        ...face(n),
        textAlign: n.align || "start",
        ...(n.wrap ? { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } : { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }),
        ...(n.gravity && n.gravity !== "top" ? { alignSelf: n.gravity === "center" ? "center" : "flex-end" } : {}),
        ...(n.lineSpacing ? { lineHeight: `calc(1.4em + ${n.lineSpacing})` } : {}),
      };
      return (
        <div {...tag} className={n._g ? "lb-fx-ghost" : undefined} style={style}>
          {n.wrap && n.maxLines ? <div style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: n.maxLines, overflow: "hidden" }}>{inner}</div> : inner}
        </div>
      );
    }
    case "box": {
      const base = n.layout === "baseline";
      const line = base || n.layout === "horizontal";
      const g = n.background;
      const style = clean({
        position: "relative",
        ...s,
        background: g?.type === "linearGradient" ? `linear-gradient(${g.angle},${[g.startColor, g.centerColor && `${g.centerColor} ${g.centerPosition || "50%"}`, g.endColor].filter(Boolean).join(",")})` : n.backgroundColor,
        width: n.width ?? s.width,
        height: n.height,
        maxWidth: n.maxWidth,
        maxHeight: n.maxHeight,
        padding: n.paddingAll ? sp(n.paddingAll) : pad,
        borderRadius: n.cornerRadius && sp(n.cornerRadius),
        border: n.borderWidth && `${typeof (BW[n.borderWidth] ?? n.borderWidth) === "number" ? `${BW[n.borderWidth]}px` : n.borderWidth} solid ${n.borderColor || "transparent"}`,
        display: "flex",
        flexDirection: line ? "row" : "column",
        overflow: "hidden",
        justifyContent: n.justifyContent,
        alignItems: base ? "baseline" : n.alignItems,
      });
      for (const [k, side] of [["paddingTop", 0], ["paddingEnd", 1], ["paddingBottom", 2], ["paddingStart", 3]]) {
        if (!n[k]) continue;
        // One side on its own: spelled out, as React does not mix the short and long forms.
        const all = style.padding === undefined ? ["0px"] : String(typeof style.padding === "number" ? `${style.padding}px` : style.padding).split(" ");
        const four = [all[0], all[1] ?? all[0], all[2] ?? all[0], all[3] ?? all[1] ?? all[0]];
        const v = sp(n[k]);
        four[side] = typeof v === "number" ? `${v}px` : v;
        style.padding = four.join(" ");
      }
      let first = true;
      return (
        <div {...tag} className={grow ? "lb-fx-body" : undefined} style={style}>
          {(n.contents || []).map((c, i) => {
            const el = <Node key={i} n={c} dir={n.layout} gap={first || c.type === "filler" ? null : n.spacing} live={live} />;
            if (c.position !== "absolute") first = false;
            return el;
          })}
        </div>
      );
    }
    default:
      return null;
  }
}

function Bubble({ b, live }) {
  const size = b.size || "mega";
  const part = (k) => {
    const n = b[k];
    if (!n) return null;
    const st = b.styles?.[k] || {};
    const pad = k === "hero" || n.type !== "box" ? null : k === "footer" ? "10px" : b.size ? PAD[size] : k === "body" && b.footer ? "20px 20px 10px" : "20px";
    return (
      <div key={k} className={k === "body" ? "lb-fx-grow" : undefined} style={st.backgroundColor ? { background: st.backgroundColor } : undefined}>
        {st.separator && <div style={{ height: 1, background: st.separatorColor || "#d4d6da" }} />}
        <Node n={{ ...n, flex: undefined }} dir="vertical" pad={pad} grow={k === "body"} live={live} />
      </div>
    );
  };
  return (
    <div className="lb-fx" style={{ width: WIDE[size], borderRadius: ROUND[size] || 10 }}>
      {flex.BLOCKS.map(part)}
    </div>
  );
}

// `live`: the parts that do something can be reached with the keyboard too.
export const FlexView = React.forwardRef(function FlexView({ contents, live }, ref) {
  if (contents?.type === "carousel") {
    return (
      <div className="lb-fx-rail" ref={ref}>
        {contents.contents.map((b, i) => (
          <Bubble key={i} b={b} live={live} />
        ))}
      </div>
    );
  }
  return contents ? <Bubble b={contents} live={live} /> : null;
});

// Any content drawn small enough to fit its frame, on the chat's own blue.
export function Thumb({ children, className = "" }) {
  const box = useRef(null);
  const inner = useRef(null);
  useLayoutEffect(() => {
    const fit = () => {
      const [b, e] = [box.current, inner.current];
      if (!b || !e || !e.offsetWidth) return;
      const pad = b.clientWidth < 100 ? 8 : 20;
      const z = Math.min((b.clientWidth - pad) / e.offsetWidth, (b.clientHeight - pad) / e.offsetHeight, 0.9);
      e.style.transform = `scale(${z}) translate(-50%,-50%)`;
      e.style.visibility = "visible";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  return (
    <span className={`lb-fx-thumb ${className}`} ref={box} aria-hidden="true">
      <span ref={inner}>{children}</span>
    </span>
  );
}

// A card as a small picture. mode: see flexCard.fill.
export const CardThumb = React.memo(function CardThumb({ card, vals, mode = "demo", className }) {
  const contents = useMemo(() => {
    const d = flex.fill(card, vals, mode);
    return d.type === "carousel" ? { ...d, contents: d.contents.slice(0, 2) } : d;
  }, [card, vals, mode]);
  return (
    <Thumb className={className}>
      <FlexView contents={contents} />
    </Thumb>
  );
});

export const TextThumb = ({ text, className }) => (
  <Thumb className={className}>
    <span className="lb-ph-bub">{String(text || "").slice(0, 120)}</span>
  </Thumb>
);
