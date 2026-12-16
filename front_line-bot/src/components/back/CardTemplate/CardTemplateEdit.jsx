import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Input, Switch } from "antd";
import { CopyOutlined, DownOutlined, ExportOutlined, LeftOutlined, MobileOutlined } from "@ant-design/icons";
import apiauth from "../../../config/apiauth";
import apiForm from "../../../config/apiForm";
import config from "../../../config/configapi";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import copyText from "../../../ui/copyText";
import { PageSkeleton } from "../../../ui/Skeleton";
import { Err, readPicture } from "../../../ui/flex/CardForm";
import { packUploads } from "../../../ui/flex/cardVals";
import { CardThumb } from "../../../ui/flex/FlexView";
import flex from "../../../ui/flex/flexCard";
import { ask } from "../../owner/Keyword/keywordLib";
import PartsEditor, { ColorsEditor } from "./PartsEditor";
import TemplatePreview from "./TemplatePreview";
import "../../owner/Keyword/keyword.css";
import "./cardTemplate.css";

// /admin/card_templates/new and /edit/:id. A new design starts from pasted Flex JSON or a copy of one;
// then the operator says which parts customers fill in, what they are called and which colours change.

const SIMULATOR = "https://developers.line.biz/flex-simulator/";
// A public picture LINE uses in its own examples: stands in, in the Simulator, for one only we can see.
// The address it stands for goes along, so a card pasted back gets its own pictures again.
const STAND_IN = "https://developers-resource.landpress.line.me/fx/img/01_1_cafe.png";
const HOME = new URL(config.API_SERVER, window.location.origin).href;
const toPublic = (u) => (flex.isStored(u) && HOME.startsWith("https:") ? HOME + u : /^https:/.test(u) ? u : `${STAND_IN}?was=${encodeURIComponent(u)}`);
const fromPublic = (u) => (u.startsWith(`${STAND_IN}?was=`) ? decodeURIComponent(u.slice(STAND_IN.length + 5)) : u.startsWith(`${HOME}app/images/`) ? u.slice(HOME.length) : u);

const clone = (x) => JSON.parse(JSON.stringify(x));
const pretty = (doc) => JSON.stringify(doc, null, 2);
const inner = (t) => ({ doc: t.doc, marks: t.marks, colors: t.colors });

export default function CardTemplateEdit() {
  const { c } = useCopy();
  const navigate = useNavigate();
  const id = Number(useParams().id) || null;
  const copyOf = useLocation().state?.copy;

  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [t, setT] = useState(null); // { name, detail, on, uses, doc, marks, colors }; null = nothing to start from yet
  const [orig, setOrig] = useState("");
  const [src, setSrc] = useState("");
  const [srcErr, setSrcErr] = useState([]);
  const [srcOpen, setSrcOpen] = useState(false);
  const [open, setOpen] = useState(null); // the part being set, and the one inside a group
  const [sub, setSub] = useState(null);
  const [vals, setVals] = useState(null);
  const [tab, setTab] = useState("chat");
  const [phone, setPhone] = useState(false);
  const [tried, setTried] = useState(false);
  const [refused, setRefused] = useState({});
  const [saving, setSaving] = useState(false);
  const files = useRef(new Map());
  const page = useRef(null);
  const chat = useRef(null);
  const closePhone = useCallback(() => setPhone(false), []);

  const begin = useCallback((next, saved) => {
    setT(next);
    setOrig(saved ? JSON.stringify(next) : "");
    setSrc(pretty(next.doc));
    setSrcErr([]);
  }, []);
  const duplicate = useCallback(
    (x) => begin({ name: `${x.name.slice(0, 30 - c("ct_copy_end").length)}${c("ct_copy_end")}`, detail: x.detail, on: false, uses: 0, ...clone(x.card) }, false),
    // The copy dictionary is the same for a whole visit.
    [begin] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiauth.get("api/cardTemplate");
      const row = data.find((x) => x.id === (id || copyOf));
      setList(data);
      if (row && id) begin({ name: row.name, detail: row.detail || "", on: row.status === 0, uses: row.uses, ...clone(row.card) }, true);
      else if (row) duplicate(row);
    } catch {
      setFailed(true);
    }
  }, [id, copyOf, begin, duplicate]);
  useEffect(() => {
    load();
    window.scrollTo(0, 0);
  }, [load]);
  useEffect(() => {
    const map = files.current;
    return () => map.forEach((_, u) => URL.revokeObjectURL(u));
  }, []);

  const dirty = !!t && JSON.stringify(t) !== orig;
  useEffect(() => {
    if (!dirty) return undefined;
    const onLeave = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const found = useMemo(() => {
    if (!t) return {};
    const e = {};
    if (!t.name.trim()) e.name = "name";
    else if ((list || []).some((x) => x.id !== id && x.name.trim() === t.name.trim())) e.name = "name_taken";
    return { ...e, ...flex.checkTemplate(t) };
  }, [t, list, id]);
  const errors = { ...(tried ? found : {}), ...refused };
  const wrong = Object.keys(errors).length;
  const { doc, marks, colors } = t || {};
  const card = useMemo(() => (doc ? { doc, marks, colors } : null), [doc, marks, colors]);

  // The part being set gets a ring in the phone.
  useEffect(() => {
    const box = chat.current;
    if (!box) return;
    box.querySelectorAll(".is-at").forEach((e) => e.classList.remove("is-at"));
    if (!open) return;
    const hits = [...box.querySelectorAll("[data-f]")].filter((e) => e.dataset.f === open || (sub && e.dataset.f === sub));
    hits.forEach((e) => e.classList.add("is-at"));
    if (!hits[0]) return;
    const a = hits[0].getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.top < b.top + 8 || a.top > b.bottom - 40) box.scrollTop += a.top - b.top - 60;
  }, [open, sub, card, tab, vals, phone]);

  if (failed) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("gp_load_fail")}</p>
        <Button onClick={load}>{c("retry")}</Button>
      </div>
    );
  }
  if (!list) return <PageSkeleton />;
  if (id && !t) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("ct_x_TEMPLATE_GONE")}</p>
        <Button onClick={() => navigate("/admin/card_templates")}>{c("ct_all")}</Button>
      </div>
    );
  }

  const say = (x) => c(`ct_v_${x.code}`, { ...x, card: x.n ? c("kw_card_n", { n: x.n }) : c("ct_card") });
  const change = (patch) => {
    setRefused({});
    setT((old) => ({ ...old, ...(typeof patch === "function" ? patch(old) : patch) }));
  };

  // ─── the JSON ───
  const takeSrc = (text) => {
    setSrc(text);
    if (!t && !text.trim()) return setSrcErr([]);
    const r = flex.read(text);
    setSrcErr(r.err || []);
    if (r.err) return undefined;
    const now = flex.strip(r.doc, fromPublic);
    setVals(null);
    if (t) return change((old) => ({ doc: now, marks: flex.guess(now, old.marks), colors: flex.guessColors(now, old.colors) }));
    let n = 0;
    flex.each(flex.partsOf(now), (p) => (n += p.kind !== "repeat" && p.kind !== "number" ? 1 : 0));
    begin({ name: "", detail: "", on: false, uses: 0, doc: now, marks: flex.guess(now), colors: flex.guessColors(now) }, false);
    OpenNotification({ message: c("ct_read", { n }), type: 1 });
    window.scrollTo(0, 0);
    return setTimeout(() => page.current?.querySelector("#ct-name")?.focus({ preventScroll: true }), 50);
  };
  const copyJson = async () => {
    const ok = await copyText(pretty(flex.strip(t.doc, toPublic)));
    OpenNotification({ message: c(ok ? "ct_copied" : "ct_copy_fail"), type: ok ? 1 : 4 });
  };

  // ─── the parts ───
  // edit changes the doc it is given; more: marks to change at the same time.
  const onDoc = (edit, more) => {
    const now = clone(t.doc);
    edit(now);
    setSrc(pretty(now));
    setSrcErr([]);
    change((old) => ({ doc: now, marks: more ? Object.entries(more).reduce((m, [k, v]) => ({ ...m, [k]: { ...m[k], ...v } }), old.marks) : old.marks }));
  };
  const onMark = (key, patch) => {
    if (!("label" in patch)) setVals(null);
    if (patch.on && key.includes("|")) setSub(key);
    change((old) => {
      const next = { ...old.marks, [key]: { ...old.marks[key], ...patch } };
      // A button that copied this text has nothing typed to copy any more: it copies the fixed one.
      if (patch.on === false) for (const [k, m] of Object.entries(next)) if (m.from === key) next[k] = { ...m, from: undefined };
      return { marks: next };
    });
  };
  const onPicture = (file, put) =>
    readPicture(file, c, (src2) => {
      files.current.set(src2, file);
      put(src2);
    });
  const onRecolor = (from, to) => {
    const now = flex.paint(clone(t.doc), { [from]: to });
    const keep = t.colors;
    setSrc(pretty(now));
    setVals(null);
    change({ doc: now, colors: flex.guessColors(now, { ...keep, [to]: keep[to] || keep[from] }) });
  };
  const onColor = (hex, patch) => {
    setVals(null);
    change((old) => ({ colors: { ...old.colors, [hex]: { ...old.colors[hex], ...patch } } }));
  };
  const openPart = (key, within, go) => {
    setOpen(key);
    const p = key && flex.partsOf(t.doc).find((q) => q.key === key);
    setSub(within || (p?.inner?.length === 1 ? p.inner[0].key : null));
    if (!go) return;
    setTimeout(() => {
      const el = [...(page.current?.querySelectorAll("[data-part]") || [])].filter((e) => e.dataset.part === (within || key)).pop();
      const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
      el?.querySelector(".lb-cf input:not([type=file]):not([type=checkbox]),.lb-cf textarea")?.focus({ preventScroll: true });
    }, 50);
  };
  const onPart = (f) => {
    if (!f) return;
    setPhone(false);
    const key = f.split("|")[0];
    openPart(key, f.includes("|") ? f : null, true);
  };

  // ─── saving ───
  const stop = (e) => {
    const first = Object.keys(e)[0];
    setPhone(false);
    if (first === "name") page.current?.querySelector("#ct-name")?.focus();
    else if (first === "parts" || first === "doc") page.current?.querySelector(".lb-ct-cols")?.scrollIntoView({ block: "center" });
    else openPart(first.split("|")[0], first.includes("|") ? first : null, true);
  };
  const badJson = (list2) => {
    setSrcErr(list2);
    setSrcOpen(true);
    setTimeout(() => page.current?.querySelector("#ct-src")?.scrollIntoView({ block: "center" }), 50);
  };
  const save = async () => {
    setTried(true);
    if (Object.keys(found).length) return stop(found);
    if (srcErr.length) return badJson(srcErr);
    const { body, multipart } = packUploads({ name: t.name.trim(), detail: t.detail.trim(), status: t.on ? 0 : 1, ...inner(t) }, files.current);
    const api = multipart ? apiForm : apiauth;
    setSaving(true);
    try {
      const { data } = id ? await api.put(`api/cardTemplate/${id}`, body) : await api.post("api/cardTemplate", body);
      OpenNotification({ message: c(t.on ? "ct_did_save" : "ct_did_save_off"), type: 1 });
      return navigate("/admin/card_templates", { state: { at: data.id } });
    } catch (err) {
      const { code, fields, problems } = err.response?.data || {};
      setSaving(false);
      if (code === "FLEX_INVALID") return badJson(problems);
      if (fields) {
        setRefused(fields);
        return stop(fields);
      }
      const known = ["TEMPLATE_GONE", "IMAGE_TOO_BIG", "IMAGE_TYPE", "IMAGE_BAD"].includes(code);
      return OpenNotification({ message: c(known ? `${code === "TEMPLATE_GONE" ? "ct" : "kw"}_x_${code}` : "gp_fail"), type: 4 });
    }
  };
  const leave = async () => {
    if (dirty && !(await ask({ title: c("kw_leave_t"), text: c("ct_leave_p"), confirmButtonText: c("gp_leave_ok"), cancelButtonText: c("gp_leave_no") }))) return;
    navigate("/admin/card_templates", { state: { at: id } });
  };

  const jsonField = (rows, rest) => (
    <>
      <Input.TextArea id="ct-src" className="lb-ct-code" rows={rows} spellCheck={false} value={src} status={srcErr.length ? "error" : ""} onChange={(e) => takeSrc(e.target.value)} {...rest} />
      {srcErr.map((x, i) => (
        <Err key={i}>{say(x)}</Err>
      ))}
    </>
  );
  const simulator = (
    <Button icon={<ExportOutlined />} href={SIMULATOR} target="_blank" rel="noopener noreferrer">
      {c("ct_sim")}
    </Button>
  );
  const status = wrong ? c("kw_bad", { n: wrong }) : srcErr.length ? c("ct_json_bad") : t?.uses ? c("ct_keeps", { n: t.uses }) : dirty ? c("kw_unsaved") : "";

  return (
    <div ref={page}>
      <div className="lb-kw-top">
        <button type="button" className="lb-gp-back" onClick={leave}>
          <LeftOutlined />
          {c("ct_all")}
        </button>
      </div>
      <div className="lb-gp lb-kw">
        {!t ? (
          <div className="lb-gp-left">
            <section className="lb-panel lb-kw-part">
              <div className="lb-kw-part-top">
                <h3>
                  <label htmlFor="ct-src">{c("ct_paste")}</label>
                </h3>
                {simulator}
              </div>
              {jsonField(11, { placeholder: '{ "type": "bubble", "body": { … } }' })}
              <p className="lb-gp-hint">{c("ct_paste_p")}</p>
            </section>
            {list.length > 0 && (
              <section className="lb-panel lb-kw-part">
                <div className="lb-kw-part-top">
                  <h3>{c("ct_from")}</h3>
                  <p>{c("ct_from_p")}</p>
                </div>
                <div className="lb-kw-pick">
                  {list.map((x) => (
                    <button key={x.id} type="button" onClick={() => duplicate(x)}>
                      <CardThumb card={x.card} mode="demo" />
                      <b>{x.name}</b>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="lb-gp-left">
            <section className="lb-panel lb-kw-part">
              <div className="lb-kw-part-top">
                <h3>{c("ct_names")}</h3>
                <label className="lb-gp-onoff">
                  <Switch checked={t.on} onChange={(on) => change({ on })} />
                  {c(t.on ? "ct_is_on" : "ct_is_off")}
                </label>
              </div>
              <div className="lb-cf-two">
                <div>
                  <label className="lb-cf-l" htmlFor="ct-name">
                    <span>{c("ct_name")}</span>
                    <small className="num">{t.name.length}/30</small>
                  </label>
                  <Input id="ct-name" maxLength={30} value={t.name} status={errors.name ? "error" : ""} autoComplete="off" placeholder={c("ct_name_ph")} onChange={(e) => change({ name: e.target.value })} />
                  <Err>{errors.name && c(`ct_e_${errors.name}`)}</Err>
                </div>
                <div>
                  <label className="lb-cf-l" htmlFor="ct-detail">
                    <span>
                      {c("ct_detail")}
                      <i> {c("kw_opt")}</i>
                    </span>
                    <small className="num">{t.detail.length}/60</small>
                  </label>
                  <Input id="ct-detail" maxLength={60} value={t.detail} autoComplete="off" placeholder={c("ct_detail_ph")} onChange={(e) => change({ detail: e.target.value })} />
                </div>
              </div>
            </section>

            <section className="lb-panel lb-kw-part">
              <div className="lb-kw-part-top">
                <h3>{c("ct_parts")}</h3>
                <p>{c("ct_parts_tip")}</p>
              </div>
              <p className="lb-ct-say">{c("ct_parts_p")}</p>
              <PartsEditor t={t} errors={errors} open={open} sub={sub} onOpen={openPart} onSub={setSub} onMark={onMark} onDoc={onDoc} onPicture={onPicture} />
            </section>

            <section className="lb-panel lb-kw-part">
              <div className="lb-kw-part-top">
                <h3>{c("ct_colors")}</h3>
                <p>{c("kw_colors_p")}</p>
              </div>
              <ColorsEditor t={t} onRecolor={onRecolor} onColor={onColor} />
            </section>

            <details className="lb-panel lb-kw-part lb-ct-json" open={srcOpen} onToggle={(e) => setSrcOpen(e.currentTarget.open)}>
              <summary>
                <h3>Flex JSON</h3>
                <span>{c("ct_json_p")}</span>
                <DownOutlined />
              </summary>
              {jsonField(14, { "aria-label": "Flex JSON" })}
              <div className="lb-ct-json-acts">
                <Button icon={<CopyOutlined />} onClick={copyJson}>
                  {c("ct_json_copy")}
                </Button>
                {simulator}
              </div>
            </details>

            <div className="lb-panel lb-kw-bar">
              <p className={wrong || srcErr.length ? "is-bad" : ""} role="status">
                {status}
              </p>
              <Button className="lb-gp-see" icon={<MobileOutlined />} onClick={() => setPhone(true)}>
                {c("kw_preview")}
              </Button>
              <Button onClick={leave}>{c("gp_cancel")}</Button>
              <Button type="primary" loading={saving} onClick={save}>
                {c("kw_save")}
              </Button>
            </div>
          </div>
        )}
        <TemplatePreview ref={chat} card={card} vals={vals} onVals={setVals} tab={tab} onTab={setTab} files={files.current} open={phone} onClose={closePhone} editing onPart={onPart} />
      </div>
    </div>
  );
}
