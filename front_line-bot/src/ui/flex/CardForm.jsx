import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Button, Input, Select } from "antd";
import { DeleteOutlined, PictureOutlined, PlusOutlined } from "@ant-design/icons";
import OpenNotification from "../../Toast/OpenNotification";
import { Grip, SortList, SortRow } from "../../components/owner/Game/parts";
import { moveTo } from "../../components/owner/Game/gameLib";
import { useCopy } from "../copy";
import { fitImage } from "../ImageFit";
import { IMAGE_MAX_MB as MB } from "../upload";
import { stripScheme } from "../UrlInput";
import { cardUrl } from "./FlexView";
import { withId } from "./cardVals";
import { focusIn } from "./useSpot";
import flex from "./flexCard";
import "./cardForm.css";

// The form a customer fills in for a card, made from the card's own parts (flexCard.partsOf) and marks.
// Every field carries data-ref, the same reference the preview (data-r) and the errors use.

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const SHORT = 40; // two texts this short in a row share a line
const LONG = 100; // over this a text gets more than one line
const ACT = { uri: "kw_act_uri", msg: "kw_act_msg", copy: "kw_act_copy", tel: "kw_act_tel" };

// A card picture is stored at most this long a side (back_line-bot app/services/image.js CARD_MAX).
const SIDE = 1024;
const ratioNum = (r) => {
  const [w, h] = String(r || "1:1").split(":").map(Number);
  return w > 0 && h > 0 ? w / h : 1;
};
// The pixel size a picture is fitted to, for a place in the card shaped `ratio`.
export const specOf = (ratio) => {
  const k = ratioNum(ratio);
  return k >= 1 ? { width: SIDE, height: Math.round(SIDE / k), label: ratio } : { width: Math.round(SIDE * k), height: SIDE, label: ratio };
};
// A picture whose own shape is not its place's: LINE shows its middle.
const offShape = (v, ratio) => v?.w > 0 && v?.h > 0 && Math.abs(v.w / v.h / ratioNum(ratio) - 1) > 0.01;

export const Seg = ({ value, options, onChange, label, disabled }) => (
  <div className="lb-cmp-seg is-small" role="group" aria-label={label}>
    {options.map(([v, text]) => (
      <button key={v} type="button" aria-pressed={value === v} disabled={disabled} onClick={() => onChange(v)}>
        {text}
      </button>
    ))}
  </div>
);

const Head = ({ text, opt, count, htmlFor }) => {
  const { c } = useCopy();
  const Tag = htmlFor ? "label" : "div";
  return (
    <Tag className="lb-cf-l" {...(htmlFor ? { htmlFor } : {})}>
      <span>
        {text}
        {opt && <i> {c("kw_opt")}</i>}
      </span>
      {count && <small className="num">{count}</small>}
    </Tag>
  );
};

export const Err = ({ children }) =>
  children ? (
    <p className="lb-gp-err" role="alert">
      {children}
    </p>
  ) : null;

const no = (message) => OpenNotification({ message, type: 4 });
// A file the card can take, or a word on why not.
const okPicture = (file, c) => {
  if (!file) return false;
  const why = !TYPES.includes(file.type) ? c("kw_img_type") : file.size > MB * 1024 * 1024 ? c("kw_img_big", { n: MB }) : "";
  if (why) no(why);
  return !why;
};

// A picture file as a blob: address, done(src, width, height), or a word on why not.
export const readPicture = (file, c, done) => {
  if (!okPicture(file, c)) return;
  const src = URL.createObjectURL(file);
  const im = new Image();
  im.onload = () => done(src, im.naturalWidth, im.naturalHeight);
  im.onerror = () => {
    URL.revokeObjectURL(src);
    no(c("kw_img_bad"));
  };
  im.src = src;
};

export default forwardRef(function CardForm({ card, vals, errors = {}, onChange, files, words = [], onTab, disabled }, ref) {
  const { c } = useCopy();
  const box = useRef(null);
  const [tabs, setTabs] = useState({}); // which card of a carousel is open, by part key
  const [next, setNext] = useState(null); // a field to go to once it is on screen
  const parts = useMemo(() => flex.partsOf(card.doc), [card.doc]);
  const marks = card.marks;
  const origins = useRef(new Map()); // a fitted picture's blob: address -> the file it was cut from

  const tabOf = (key) => Math.min(tabs[key] || 0, Math.max(0, (vals[key] || []).length - 1));
  const openTab = (key, i) => {
    setTabs((t) => ({ ...t, [key]: i }));
    onTab?.(i);
  };

  useImperativeHandle(ref, () => ({
    focus(to) {
      const at = /^(.+)@(\d+)@/.exec(to);
      const rep = at && parts.find((p) => p.key === at[1]);
      if (rep?.of === "card") openTab(rep.key, Number(at[2]));
      setNext({ to });
    },
  }));
  useEffect(() => {
    if (!next) return;
    setNext(null);
    focusIn(box.current, next.to);
  }, [next]);

  const set = (key, v) => onChange((old) => ({ ...old, [key]: v }));
  const setIn = (key, id, inner, v) => onChange((old) => ({ ...old, [key]: (old[key] || []).map((it) => (it._id === id ? { ...it, [inner]: v } : it)) }));
  const setRatio = (key, v) => onChange((old) => ({ ...old, ratio: { ...old.ratio, [key]: v } }));
  const say = (at, label) => {
    const code = errors[at];
    if (!code) return null;
    return c(`kw_e_${code}`, { label });
  };

  // ─── one field ───
  const text = (p, v, at, put, { bare, rows } = {}) => {
    const m = marks[p.key];
    const id = `cf-${at.replace(/[^\w-]/g, "_")}`;
    const long = m.max > (bare ? 160 : LONG);
    const props = {
      id,
      "data-ref": at,
      maxLength: m.max,
      value: v || "",
      disabled,
      status: errors[at] ? "error" : "",
      "aria-invalid": !!errors[at],
      ...(bare ? { "aria-label": m.label, placeholder: m.label } : {}),
      onChange: (e) => put(flex.noHidden(e.target.value)),
    };
    return (
      <div>
        {!bare && <Head text={m.label} opt={m.opt} count={`${(v || "").length}/${m.max}`} htmlFor={id} />}
        {long ? <Input.TextArea {...props} autoSize={{ minRows: rows || 3, maxRows: 10 }} /> : <Input {...props} autoComplete="off" />}
        <Err>{say(at, m.label)}</Err>
      </div>
    );
  };

  const url = (v, at, put, label) => (
    <Input
      data-ref={at}
      addonBefore="https://"
      inputMode="url"
      maxLength={flex.ACT_MAX.uri}
      placeholder="www.example.com"
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      aria-label={label}
      aria-invalid={!!errors[at]}
      status={errors[at] ? "error" : ""}
      disabled={disabled}
      value={v || ""}
      onChange={(e) => put(stripScheme(flex.noHidden(e.target.value)))}
    />
  );

  const link = (p, v, at, put) => (
    <div>
      <Head text={marks[p.key].label} opt={marks[p.key].opt} />
      {url(v, at, put, marks[p.key].label)}
      <Err>{say(at, marks[p.key].label)}</Err>
    </div>
  );

  const button = (p, v, at, put) => {
    const m = marks[p.key];
    const b = v || { label: "", act: "uri", val: "" };
    const val = String(b.val || "");
    const strange = b.act === "msg" && val.trim() && !words.some((w) => flex.same(w, val));
    const hint = c(`kw_val_${b.act}`);
    return (
      <div className="lb-cf-btn">
        <div>
          <Input
            data-ref={`${at}:label`}
            maxLength={m.max || 30}
            placeholder={c("kw_btn_name")}
            aria-label={c("kw_btn_name")}
            autoComplete="off"
            status={errors[`${at}:label`] ? "error" : ""}
            aria-invalid={!!errors[`${at}:label`]}
            disabled={disabled}
            value={b.label || ""}
            onChange={(e) => put({ ...b, label: flex.noHidden(e.target.value) })}
          />
          <Err>{say(`${at}:label`)}</Err>
        </div>
        <Select
          data-ref={`${at}:act`}
          aria-label={c("kw_btn_act")}
          value={b.act}
          disabled={disabled}
          options={Object.entries(ACT).map(([value, key]) => ({ value, label: c(key) }))}
          onChange={(act) => put({ ...b, act, val: "" })}
        />
        <div className="is-wide">
          {b.act === "uri" ? (
            url(val, `${at}:val`, (x) => put({ ...b, val: x }), hint)
          ) : (
            <Input
              data-ref={`${at}:val`}
              maxLength={flex.ACT_MAX[b.act]}
              inputMode={b.act === "tel" ? "tel" : undefined}
              placeholder={hint}
              aria-label={hint}
              autoComplete="off"
              status={errors[`${at}:val`] ? "error" : ""}
              aria-invalid={!!errors[`${at}:val`]}
              disabled={disabled}
              value={val}
              onChange={(e) => put({ ...b, val: flex.noHidden(e.target.value) })}
            />
          )}
          <Err>{say(`${at}:val`)}</Err>
          {b.act === "msg" && words.length > 0 && (
            <div className="lb-cf-chips" role="group" aria-label={c("kw_chips")}>
              {words.map((w) => (
                <button key={w} type="button" aria-pressed={flex.same(w, val)} disabled={disabled} onClick={() => put({ ...b, val: w })}>
                  {w}
                </button>
              ))}
            </div>
          )}
          {b.act === "msg" && <p className={`lb-gp-hint${strange ? " is-warn" : ""}`}>{c(strange ? "kw_msg_none" : "kw_msg_hint")}</p>}
        </div>
      </div>
    );
  };

  // The shape of a picture's place: the one chosen for it, else the card's own.
  const shapeAt = (p, rep) => {
    const n = flex.nodeOf(card.doc, p, rep || undefined);
    const chosen = marks[p.key].ratio && vals.ratio?.[p.key];
    return chosen && chosen !== "fit" ? chosen : n?.aspectRatio || "1:1";
  };
  // Every picture is fitted to its place's size before it is used, so pictures of any size come out alike.
  const fit = async (file, put, ratio, again) => {
    const out = await fitImage(file, specOf(ratio), { always: again, original: false });
    if (!out) return;
    readPicture(out, c, (src, w, h) => {
      files.set(src, out);
      origins.current.set(src, file);
      put({ src, w, h });
    });
  };
  const pick = (file, put, ratio) => okPicture(file, c) && fit(file, put, ratio, false);
  // Fit again from the file it came from; a stored picture is fetched back first.
  const refit = async (v, put, ratio) => {
    let file = origins.current.get(v.src);
    if (!file) {
      try {
        const r = await fetch(cardUrl(v.src), { mode: "cors" });
        if (!r.ok) throw new Error(String(r.status));
        const blob = await r.blob();
        file = new File([blob], "picture." + (blob.type.split("/")[1] || "jpg"), { type: blob.type });
      } catch (e) {
        return no(c("kw_img_bad"));
      }
    }
    fit(file, put, ratio, true);
  };
  const image = (p, v, at, put, rep) => {
    const m = marks[p.key];
    const ratio = shapeAt(p, rep);
    const [rw, rh] = ratio.split(":");
    // With no shape chosen, a lone picture keeps its own: nothing is cut.
    const own = m.ratio && !rep && (!vals.ratio?.[p.key] || vals.ratio[p.key] === "fit");
    const off = !own && offShape(v, ratio);
    return (
      <div>
        <Head text={m.label} opt={m.opt} />
        <div className="lb-cf-im">
          <label className={`lb-cf-pic${v?.src ? " has" : ""}${errors[at] ? " is-bad" : ""}`} style={{ aspectRatio: `${rw} / ${rh}` }}>
            {v?.src ? <img src={cardUrl(v.src)} alt="" /> : <PictureOutlined />}
            <input
              type="file"
              accept={TYPES.join(",")}
              data-ref={at}
              disabled={disabled}
              aria-label={`${m.label}: ${c(v?.src ? "kw_img_change" : "kw_img_pick")}`}
              onChange={(e) => {
                pick(e.target.files[0], put, ratio);
                e.target.value = "";
              }}
            />
          </label>
          <div>
            {m.ratio && !rep && (
              <Seg
                label={c("kw_shape")}
                value={shapeAt(p)}
                options={[["16:9", c("kw_shape_wide")], ["1:1", c("kw_shape_sq")]]}
                onChange={(x) => setRatio(p.key, x)}
                disabled={disabled}
              />
            )}
            <span className="lb-gp-hint">
              {off ? c("kw_img_off") : v?.src ? c("kw_img_press") : c("kw_img_hint", { size: `${specOf(ratio).width}×${specOf(ratio).height}`, ratio })}
            </span>
            {v?.src && (
              <span className="lb-cf-im-acts">
                <Button size="small" disabled={disabled} onClick={() => refit(v, put, ratio)}>
                  {c("kw_img_fit")}
                </Button>
                <Button size="small" disabled={disabled} onClick={() => put(null)}>
                  {c("kw_img_out")}
                </Button>
              </span>
            )}
          </div>
        </div>
        <Err>{say(at, m.label)}</Err>
      </div>
    );
  };

  const draw = (p, v, at, put, o = {}) => {
    if (p.kind === "text") return text(p, v, at, put, o);
    if (p.kind === "image") return image(p, v, at, put, o.rep);
    if (p.kind === "link") return link(p, v, at, put);
    return (
      <div>
        {!o.bare && <Head text={marks[p.key].label} opt={marks[p.key].opt} />}
        {button(p, v, at, put)}
      </div>
    );
  };

  // ─── a list: buttons, rows, or the cards of a carousel ───
  const inside = (p) => p.inner.filter((q) => q.kind !== "number" && marks[q.key]?.on);
  const fields = (p, item, i) => {
    const qs = inside(p);
    const one = (q) => draw(q, item[q.key], `${p.key}@${i}@${q.key}`, (v) => setIn(p.key, item._id, q.key, v), { bare: p.of !== "card" && q.kind !== "image" && q.kind !== "link", rep: p, rows: 2 });
    if (p.of === "row" && qs.length === 2 && qs.every((q) => q.kind === "text" && marks[q.key].max <= LONG)) {
      return (
        <div className="lb-cf-kv">
          {qs.map((q) => (
            <React.Fragment key={q.key}>{one(q)}</React.Fragment>
          ))}
        </div>
      );
    }
    return (
      <div className={p.of === "card" ? "lb-cf" : "lb-cf-row"}>
        {qs.map((q) => (
          <React.Fragment key={q.key}>{one(q)}</React.Fragment>
        ))}
      </div>
    );
  };
  const shapes = (p) =>
    inside(p)
      .filter((q) => q.kind === "image" && marks[q.key].ratio)
      .map((q) => (
        <div key={q.key}>
          <Head text={c("kw_shape_all")} />
          <Seg
            label={c("kw_shape_all")}
            value={shapeAt(q, p)}
            options={[["16:9", c("kw_shape_wide")], ["1:1", c("kw_shape_sq")]]}
            onChange={(x) => setRatio(q.key, x)}
            disabled={disabled}
          />
        </div>
      ));

  const list = (p) => {
    const m = marks[p.key];
    const items = vals[p.key] || [];
    const n = items.length;
    const full = n >= m.max;
    const least = m.many ? m.min || 0 : n;
    const cards = p.of === "card";
    const move = (from, to) => {
      set(p.key, moveTo(items, from, to));
      if (cards) openTab(p.key, to);
    };
    const add = () => {
      set(p.key, [...items, withId(flex.blankItem(card, p, n))]);
      const q = inside(p).find((x) => x.kind !== "image") || inside(p)[0];
      if (cards) openTab(p.key, n);
      if (q) setNext({ to: `${p.key}@${n}@${q.key}` });
    };
    const drop = (i) => {
      set(p.key, items.filter((_, k) => k !== i));
      if (cards) openTab(p.key, Math.max(0, Math.min(i, n - 2)));
    };
    const count = m.many ? `${n}/${m.max}` : null;

    if (cards) {
      const i = tabOf(p.key);
      const bad = (k) => Object.keys(errors).some((e) => e.startsWith(`${p.key}@${k}@`));
      return (
        <>
          {shapes(p)}
          <div>
            <Head text={m.label} count={count} />
            <div className="lb-cf-tabs" role="group" aria-label={c("kw_card_pick")}>
              {items.map((it, k) => (
                <button key={it._id} type="button" className={`num${bad(k) ? " is-bad" : ""}`} aria-pressed={k === i} aria-label={c("kw_card_n", { n: k + 1 })} onClick={() => openTab(p.key, k)}>
                  {k + 1}
                </button>
              ))}
              {m.many && (
                <button type="button" aria-label={c("kw_card_add")} disabled={full || disabled} onClick={add}>
                  <PlusOutlined />
                </button>
              )}
            </div>
            {items[i] && <React.Fragment key={items[i]._id}>{fields(p, items[i], i)}</React.Fragment>}
            {n > 1 && (
              <div className="lb-cf-chips is-acts">
                <button type="button" disabled={!i || disabled} onClick={() => move(i, i - 1)}>
                  {c("kw_card_back")}
                </button>
                <button type="button" disabled={i >= n - 1 || disabled} onClick={() => move(i, i + 1)}>
                  {c("kw_card_next")}
                </button>
                {m.many && (
                  <button type="button" disabled={n <= least || disabled} onClick={() => drop(i)}>
                    {c("kw_card_del")}
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      );
    }
    return (
      <>
        {shapes(p)}
        <div>
          <Head text={m.label} opt={m.many && !m.min} count={count} />
          {n > 0 && (
            <div className="lb-cf-its" data-sortlist>
              <SortList ids={items.map((it) => it._id)} onMove={move}>
                {items.map((it, i) => (
                  <SortRow key={it._id} id={it._id} className={`lb-cf-it${m.many ? "" : " is-set"}`} disabled={disabled || n < 2}>
                    {({ handle }) => (
                      <>
                        <Grip {...handle} id={it._id} name={`${m.label} ${i + 1}`} number={i + 1} index={i} count={n} onMove={move} disabled={disabled || n < 2} />
                        {fields(p, it, i)}
                        {m.many && <Button type="text" icon={<DeleteOutlined />} aria-label={c("kw_row_del", { name: `${m.label} ${i + 1}` })} disabled={n <= least || disabled} onClick={() => drop(i)} />}
                      </>
                    )}
                  </SortRow>
                ))}
              </SortList>
            </div>
          )}
          {m.many && !full && (
            <Button className="lb-cf-add" icon={<PlusOutlined />} disabled={disabled} onClick={add}>
              {c("kw_row_add", { name: m.label })}
            </Button>
          )}
        </div>
      </>
    );
  };

  // ─── the whole form; short texts next to each other share a line ───
  const on = parts.filter((p) => marks[p.key]?.on && (p.kind !== "repeat" || inside(p).length));
  const small = (p) => p?.kind === "text" && marks[p.key].max <= SHORT;
  const rows = [];
  for (let i = 0; i < on.length; i++) {
    if (small(on[i]) && small(on[i + 1])) rows.push([on[i], on[++i]]);
    else rows.push([on[i]]);
  }
  return (
    <div className="lb-cf" ref={box}>
      {rows.map((row) => {
        const drawn = row.map((p) => <React.Fragment key={p.key}>{p.kind === "repeat" ? list(p) : draw(p, vals[p.key], p.key, (v) => set(p.key, v))}</React.Fragment>);
        return row.length > 1 ? (
          <div key={row[0].key} className="lb-cf-two">
            {drawn}
          </div>
        ) : (
          drawn[0]
        );
      })}
    </div>
  );
});

// ─── the colours a customer may change ───
const FILLS = [["#ffffff", "kw_c_white"], ["#14171c", "kw_c_black"]];
const BTNS = [["#ffb020", "kw_c_yellow"], ["#0b7a47", "kw_c_green"], ["#d92f36", "kw_c_red"], ["#1f5fd6", "kw_c_blue"]];
export function CardColors({ card, vals, theme, onChange, disabled }) {
  const { c } = useCopy();
  const open = flex.colorsOf(card.doc).filter((x) => card.colors?.[x.hex]?.on);
  const set = (hex, v) => onChange((old) => ({ ...old, colors: { ...old.colors, [hex]: v.toLowerCase() } }));
  return (
    <div className="lb-cf-cols">
      {open.map(({ hex }) => {
        const { label, btn } = card.colors[hex];
        const now = vals.colors?.[hex] || hex;
        const seen = new Set();
        const list = [...(flex.solid(theme) ? [[theme.toLowerCase(), c("kw_c_shop")]] : []), ...(btn ? BTNS : FILLS).map(([h, k]) => [h, c(k)]), [hex, c("kw_c_first")]].filter(([h]) => !seen.has(h) && seen.add(h));
        const own = !list.some(([h]) => h === now);
        return (
          <div key={hex}>
            <Head text={label} />
            <div className="lb-cf-sws" role="group" aria-label={label}>
              {list.map(([h, name]) => (
                <button key={h} type="button" style={{ background: h }} aria-pressed={h === now} aria-label={name} title={name} disabled={disabled} onClick={() => set(hex, h)} />
              ))}
              <label className={own ? "is-on" : ""} style={own ? { background: now, color: flex.ink(now) } : undefined} title={c("kw_c_own")}>
                <PlusOutlined />
                <input type="color" value={now} disabled={disabled} aria-label={`${label}: ${c("kw_c_own")}`} onChange={(e) => set(hex, e.target.value)} />
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
}
