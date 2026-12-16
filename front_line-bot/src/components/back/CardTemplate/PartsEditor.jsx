import React, { useEffect, useRef, useState } from "react";
import { Checkbox, Input, InputNumber, Select, Switch } from "antd";
import { AppstoreOutlined, DownOutlined, EditOutlined, FontSizeOutlined, LinkOutlined, PictureOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { useCopy } from "../../../ui/copy";
import { Err } from "../../../ui/flex/CardForm";
import { cardUrl } from "../../../ui/flex/FlexView";
import flex from "../../../ui/flex/flexCard";

// What of a card the customers fill in: every part found in its JSON, with a switch. A part switched on
// gets a name and limits; one switched off is the same on every card, and its content is set here.

const ICON = { text: FontSizeOutlined, image: PictureOutlined, button: AppstoreOutlined, link: LinkOutlined, repeat: UnorderedListOutlined };
const ACTS = ["uri", "msg", "copy", "tel"];
const LONG = 40;

const nodesOf = (doc, p, rep) => (rep ? rep.idx.map((_, i) => flex.nodeOf(doc, p, rep, i)) : [flex.nodeOf(doc, p)]);

const Field = ({ label, children }) => (
  <div>
    <div className="lb-cf-l">
      <span>{label}</span>
    </div>
    {children}
  </div>
);

// A text of the card. It can be emptied while typing, but the card keeps the last one: LINE takes no
// empty text.
function Sample({ value, long, onChange, ...rest }) {
  const [draft, setDraft] = useState(null);
  const Tag = long ? Input.TextArea : Input;
  return (
    <Tag
      {...rest}
      {...(long ? { autoSize: { minRows: 2, maxRows: 8 } } : { autoComplete: "off" })}
      value={draft ?? value}
      onChange={(e) => {
        const v = flex.noHidden(e.target.value);
        setDraft(v);
        if (v.trim()) onChange(v);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

export default function PartsEditor({ t, errors, open, sub, onOpen, onSub, onMark, onDoc, onPicture, disabled }) {
  const { c } = useCopy();
  const parts = flex.partsOf(t.doc);
  const mark = (p) => t.marks[p.key] || {};
  const at = (doc, p, rep, i) => flex.nodeOf(doc, p, rep, i);
  const kind = (k) => c(`ct_k_${k}`);
  const problem = (key) => errors[key] && c(`ct_e_${errors[key]}`);

  const pictures = (p, rep) => (
    <div className="lb-ct-samples">
      {nodesOf(t.doc, p, rep).map((n, i) => (
        <label key={i} className="lb-cf-pic has">
          <img src={cardUrl(n.url)} alt="" />
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled}
            aria-label={c("ct_pic_n", { n: i + 1 })}
            onChange={(e) => {
              onPicture(e.target.files[0], (src) => onDoc((doc) => (at(doc, p, rep, i).url = src)));
              e.target.value = "";
            }}
          />
        </label>
      ))}
    </div>
  );
  const words = (p, rep, label) => (
    <div className="lb-ct-samples">
      {nodesOf(t.doc, p, rep).map((n, i) => {
        const v = flex.sampleOf(n, p.kind);
        const set = (x) =>
          onDoc((doc) => {
            const m = at(doc, p, rep, i);
            if (p.kind === "button") flex.setLabel(m, x);
            else if (p.kind === "link") m.action = flex.makeAct({ act: "uri", val: x }, m.action?.label);
            else m.text = x;
          });
        return <Sample key={i} value={v} long={p.kind === "text" && n.wrap && v.length > LONG} disabled={disabled} aria-label={`${label} ${i + 1}`} onChange={set} />;
      })}
    </div>
  );

  // What a fixed button does when pressed, or that it copies what the customer typed in a text.
  const action = (p, rep) => {
    const m = mark(p);
    const n = at(t.doc, p, rep, 0);
    const a = flex.readAct(n.action);
    const texts = parts.filter((q) => q.kind === "text" && mark(q).on);
    const setAct = (doc, next) => nodesOf(doc, p, rep).forEach((x) => (x.action = flex.makeAct(next, x.action?.label)));
    const pick = (v) => {
      if (v.startsWith("from:")) {
        const from = v.slice(5);
        onDoc((doc) => setAct(doc, { act: "copy", val: flex.at(doc, parts.find((q) => q.key === from).path).text }), { [p.key]: { from } });
      } else onDoc((doc) => setAct(doc, { act: v, val: "" }), { [p.key]: { from: undefined } });
    };
    return (
      <div className={m.from ? "" : "lb-cf-two"}>
        <Field label={c("ct_press")}>
          <Select
            value={m.from ? `from:${m.from}` : a.act}
            disabled={disabled}
            aria-label={c("ct_press")}
            style={{ width: "100%" }}
            options={[...ACTS.map((v) => ({ value: v, label: c(`kw_act_${v}`) })), ...texts.map((q) => ({ value: `from:${q.key}`, label: c("ct_copy_from", { name: mark(q).label }) }))]}
            onChange={pick}
          />
        </Field>
        {!m.from && (
          <Field label={c(`kw_val_${a.act}`)}>
            <Input
              value={a.val}
              disabled={disabled}
              autoComplete="off"
              addonBefore={a.act === "uri" ? "https://" : undefined}
              status={errors[p.key] === "need_val" ? "error" : ""}
              aria-label={c(`kw_val_${a.act}`)}
              onChange={(e) => onDoc((doc) => setAct(doc, { act: a.act, val: a.act === "uri" ? e.target.value.replace(/^\s*(?:https?:)?\/\//i, "").trim() : e.target.value }))}
            />
          </Field>
        )}
      </div>
    );
  };

  const body = (p, rep) => {
    const m = mark(p);
    const live = m.on && (!rep || mark(rep).on);
    if (!live) {
      const label = c(`ct_same_${p.kind}`);
      return (
        <>
          <Field label={label}>{p.kind === "image" ? pictures(p, rep) : words(p, rep, label)}</Field>
          {p.kind === "button" && action(p, rep)}
          <Err>{problem(p.key)}</Err>
        </>
      );
    }
    const label = c(p.kind === "image" ? "ct_demo_image" : p.kind === "link" ? "ct_demo_link" : "ct_demo");
    const limit = p.kind === "text" || p.kind === "button";
    return (
      <>
        <div className={limit ? "lb-cf-two" : ""}>
          <Field label={c("ct_label")}>
            <Input value={m.label} maxLength={30} disabled={disabled} status={errors[p.key] ? "error" : ""} placeholder={c("ct_label_ph")} autoComplete="off" aria-label={c("ct_label")} onChange={(e) => onMark(p.key, { label: e.target.value })} />
            <Err>{problem(p.key)}</Err>
          </Field>
          {limit && (
            <Field label={c("ct_max")}>
              <InputNumber value={m.max} min={1} max={p.kind === "button" ? 40 : 500} precision={0} disabled={disabled} aria-label={c("ct_max")} onChange={(v) => v && onMark(p.key, { max: v })} />
            </Field>
          )}
        </div>
        <Field label={label}>{p.kind === "image" ? pictures(p, rep) : words(p, rep, label)}</Field>
        <Checkbox checked={!!m.opt} disabled={disabled} onChange={(e) => onMark(p.key, { opt: e.target.checked })}>
          {c("ct_opt")}
        </Checkbox>
      </>
    );
  };

  const group = (p) => {
    const m = mark(p);
    return (
      <>
        {m.on && (
          <>
            <div className="lb-ct-half">
              <Field label={c("ct_group")}>
                <Input value={m.label} maxLength={30} disabled={disabled} status={errors[p.key] ? "error" : ""} autoComplete="off" aria-label={c("ct_group")} onChange={(e) => onMark(p.key, { label: e.target.value })} />
                <Err>{problem(p.key)}</Err>
              </Field>
            </div>
            <Checkbox checked={!!m.many} disabled={disabled} onChange={(e) => onMark(p.key, { many: e.target.checked })}>
              {c("ct_many")}
            </Checkbox>
            {m.many && (
              <div className="lb-ct-half lb-cf-two">
                <Field label={c("ct_min")}>
                  <InputNumber value={m.min} min={0} max={m.max} precision={0} disabled={disabled} aria-label={c("ct_min")} onChange={(v) => v != null && onMark(p.key, { min: v })} />
                </Field>
                <Field label={c("ct_most")}>
                  <InputNumber value={m.max} min={Math.max(1, m.min || 0)} max={p.of === "card" ? 12 : 20} precision={0} disabled={disabled} aria-label={c("ct_most")} onChange={(v) => v && onMark(p.key, { max: v })} />
                </Field>
              </div>
            )}
          </>
        )}
        <div className="lb-ct-subs">
          {p.inner
            .filter((q) => q.kind !== "number")
            .map((q) => {
              const w = mark(q);
              const Icon = ICON[q.kind];
              const on = sub === q.key;
              const name = (m.on && w.on && w.label) || kind(q.kind);
              return (
                <div key={q.key} className={`lb-ct-sub${on ? " is-open" : ""}${errors[q.key] ? " is-bad" : ""}`} data-part={q.key}>
                  <div className="lb-ct-sub-h">
                    <button type="button" aria-expanded={on} onClick={() => onSub(on ? null : q.key)}>
                      <Icon />
                      <b>{name}</b>
                      <span>{q.kind === "image" ? "" : nodesOf(t.doc, q, p).map((n) => flex.sampleOf(n, q.kind)).join(", ")}</span>
                      <DownOutlined />
                    </button>
                    {m.on && <Switch checked={!!w.on} disabled={disabled} aria-label={c("ct_let", { name: w.label || kind(q.kind) })} onChange={(v) => onMark(q.key, { on: v })} />}
                  </div>
                  {on && <div className="lb-cf lb-ct-sub-f">{body(q, p)}</div>}
                </div>
              );
            })}
        </div>
      </>
    );
  };

  const note = (p) => {
    const m = mark(p);
    if (p.kind === "image") return c(m.on ? "ct_n_pic" : "ct_n_pic_same");
    if (p.kind !== "repeat") return flex.sampleOf(at(t.doc, p), p.kind);
    if (p.idx.length === 1 && !(m.on && m.many)) return flex.sampleOf(at(t.doc, p.inner[0], p), p.inner[0].kind);
    const n = c("ct_n_rows", { n: p.idx.length });
    return m.on ? (m.many ? `${n} ${c("ct_n_many", { min: m.min, max: m.max })}` : n) : `${n} ${c("ct_n_same")}`;
  };

  return (
    <div>
      <div className="lb-ct-cols">
        <span>{c("ct_parts_l")}</span>
        <span>{c("ct_parts_r")}</span>
      </div>
      {parts.map((p) => {
        const m = mark(p);
        const on = open === p.key;
        const Icon = ICON[p.kind];
        const bad = errors[p.key] || p.inner?.some((q) => errors[q.key]);
        return (
          <div key={p.key} className={`lb-ct-part${on ? " is-open" : ""}${m.on ? "" : " is-fixed"}${bad ? " is-bad" : ""}`} data-part={p.key}>
            <div className="lb-ct-part-h">
              <button type="button" aria-expanded={on} onClick={() => onOpen(on ? null : p.key)}>
                <i>
                  <Icon />
                </i>
                <span>
                  <b>{m.on ? m.label || c("ct_no_label") : kind(p.of === "button" ? "button" : p.kind)}</b>
                  <small>{note(p)}</small>
                </span>
                <DownOutlined />
              </button>
              <Switch checked={!!m.on} disabled={disabled} aria-label={c("ct_let", { name: m.label || kind(p.kind) })} onChange={(v) => onMark(p.key, { on: v })} />
            </div>
            {on && <div className="lb-cf lb-ct-part-f">{p.kind === "repeat" ? group(p) : body(p)}</div>}
          </div>
        );
      })}
      <Err>{problem("parts")}</Err>
    </div>
  );
}

// The colour picker tells every colour passed on the way; the card changes once, when it closes.
function ColorSpot({ value, label, disabled, onPick }) {
  const ref = useRef(null);
  const act = useRef(onPick);
  act.current = onPick;
  useEffect(() => {
    const el = ref.current;
    const done = () => act.current(el.value.toLowerCase());
    el.addEventListener("change", done);
    return () => el.removeEventListener("change", done);
  }, []);
  useEffect(() => {
    ref.current.value = value;
  }, [value]);
  return (
    <label className="lb-ct-spot" style={{ background: value, color: flex.ink(value) }} title={label}>
      <EditOutlined />
      <input ref={ref} type="color" defaultValue={value} disabled={disabled} aria-label={label} />
    </label>
  );
}

export function ColorsEditor({ t, onColor, onRecolor, disabled }) {
  const { c } = useCopy();
  const list = flex.colorsOf(t.doc).filter((x) => t.colors[x.hex]);
  if (!list.length) return <p className="lb-gp-hint">{c("ct_c_none")}</p>;
  return (
    <div className="lb-ct-colors">
      {list.map(({ hex }, i) => {
        const x = t.colors[hex];
        return (
          <div key={i}>
            <ColorSpot value={hex} label={c("ct_c_change", { name: x.label })} disabled={disabled} onPick={(to) => to !== hex && onRecolor(hex, to)} />
            <Input value={x.label} maxLength={30} disabled={disabled} autoComplete="off" aria-label={c("ct_c_name", { n: i + 1 })} onChange={(e) => onColor(hex, { label: e.target.value })} />
            <Switch checked={!!x.on} disabled={disabled} aria-label={c("ct_c_let", { name: x.label })} onChange={(on) => onColor(hex, { on })} />
            {x.on && (
              <Checkbox checked={!!x.theme} disabled={disabled} onChange={(e) => onColor(hex, { theme: e.target.checked || undefined })}>
                {c("ct_c_theme")}
              </Checkbox>
            )}
          </div>
        );
      })}
    </div>
  );
}
