import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, Input, Switch } from "antd";
import { CheckOutlined, LeftOutlined, MobileOutlined, NotificationOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import apiauth from "../../../config/owner/apiauth";
import apiForm from "../../../config/owner/apiForm";
import { hasFeature } from "../../../config/owner/subscriptionLimits";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import { readOnly } from "../../../ui/PageToolbar";
import { PageSkeleton } from "../../../ui/Skeleton";
import CardForm, { CardColors, Err, Seg } from "../../../ui/flex/CardForm";
import { asText, freshVals, packUploads, switchCard, withIds } from "../../../ui/flex/cardVals";
import { CardThumb, FlexView, TextThumb } from "../../../ui/flex/FlexView";
import { focusIn, useSpot } from "../../../ui/flex/useSpot";
import flex from "../../../ui/flex/flexCard";
import { imgUrl } from "../Broadcast/GameSetDrawer";
import { ChatList } from "../Broadcast/PhonePreview";
import { BotSays, ChatTop, PhonePanel } from "../Game/parts";
import { useOwnerStatus } from "../panel/useOwnerStatus";
import { Design } from "./Answer";
import { ALT_MAX, ask, castsText, KW_MAX, systemWord, TEXT_MAX } from "./keywordLib";
import "./keyword.css";

// /login/keyword/new and /login/keyword/edit/:id: a word, and what the bot answers to it. The answer is
// plain text or a card made from one of the designs; the phone follows every key pressed.

const BLANK = { keyword: "", on: true, type: null, text: "", alt: "", card: null, templateId: null, own: false };
const KNOWN = ["KEYWORD_LIMIT", "CARD_EMPTY", "LINE_LIMIT", "TEMPLATE_GONE", "IMAGE_TOO_BIG", "IMAGE_TYPE", "IMAGE_BAD", "KEYWORD_GONE"];
const sameDesign = (a, b) => !!a && !!b && JSON.stringify([a.doc, a.marks, a.colors]) === JSON.stringify([b.doc, b.marks, b.colors]);

export default function KeywordEdit() {
  const { c, lang } = useCopy();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = Number(useParams().id) || null;
  const start = useLocation().state; // { keyword } typed in the chat, or { templateId } pressed in the list
  const { reload } = useOwnerStatus();
  const locked = readOnly();

  const [list, setList] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [owner, setOwner] = useState(null);
  const [failed, setFailed] = useState(false);
  // { keyword, on, type, text, alt, card: { name, doc, marks, colors, vals }, templateId, own }
  // own: the card keeps the design stored with this keyword, not today's template.
  const [d, setD] = useState(null);
  const [orig, setOrig] = useState("");
  const [picking, setPicking] = useState(false);
  const [view, setView] = useState("chat");
  const [phone, setPhone] = useState(false);
  const [tried, setTried] = useState(false);
  const [refused, setRefused] = useState({}); // what the server found, until the next change
  const [cut, setCut] = useState(false); // an emoji was just taken out of the keyword
  const [spot, setSpot] = useState(null); // the field being edited, marked in the phone
  const [saving, setSaving] = useState(false);
  const files = useRef(new Map());
  const kept = useRef(new Map()); // what was typed into each design, for coming back to it
  const form = useRef(null);
  const page = useRef(null);
  const chat = useRef(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [rows, designs, shop] = await Promise.all([
        apiauth.get("api/keyword/allKeyword/me"),
        apiauth.get("api/keyword/templates"),
        apiauth.get("api/game_provider/previewOwner"),
      ]);
      const now = { ...BLANK };
      const row = id && rows.data.find((k) => k.id === id);
      if (row) {
        Object.assign(now, { keyword: row.keyword, on: row.status === 0, type: row.type === "card" && row.card ? "card" : "text" });
        if (now.type === "card") Object.assign(now, { alt: row.alt_text || "", card: { ...row.card, vals: withIds(row.card, row.card.vals) }, templateId: row.cardTemplateId, own: true });
        else now.text = row.content;
      } else if (!id) {
        now.keyword = start?.keyword || "";
        const pick = designs.data.find((x) => x.id === start?.templateId);
        if (pick) Object.assign(now, { type: "card", templateId: pick.id, card: { name: pick.name, ...pick.card, vals: freshVals(pick.card, shop.data?.theme_color) } });
      }
      setOrig(asText(now));
      setTemplates(designs.data);
      setOwner(shop.data);
      setList(rows.data);
      setD(now);
    } catch {
      setFailed(true);
    }
  }, [id, start]);
  useEffect(() => {
    load();
    window.scrollTo(0, 0);
  }, [load]);
  useEffect(() => {
    const map = files.current;
    return () => map.forEach((_, u) => URL.revokeObjectURL(u));
  }, []);

  const dirty = !!d && asText(d) !== orig;
  useEffect(() => {
    if (!dirty) return undefined;
    const onLeave = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const theme = owner?.theme_color;
  const others = useMemo(() => (list || []).filter((k) => k.id !== id), [list, id]);
  const words = useMemo(() => [...others.filter((k) => k.status === 0).map((k) => k.keyword), "PROMOTION", "BONUSTIME"], [others]);
  const row = id && list?.find((k) => k.id === id);

  // ─── what is missing: { kw, type, text, or a card's field: an error code } ───
  const found = useMemo(() => {
    if (!d) return {};
    const e = {};
    const word = flex.tidy(d.keyword);
    if (!word) e.kw = "empty";
    else if (systemWord(word)) e.kw = "reserved";
    else if (others.some((k) => flex.same(k.keyword, word))) e.kw = "taken";
    if (!d.type) e.type = "type";
    if (d.type === "text" && !d.text.trim()) e.text = "need_text";
    if (d.type === "card") {
      const bad = flex.check(d.card, d.card.vals);
      Object.assign(e, bad);
      if (!Object.keys(bad).length && flex.vet(flex.fill(d.card, d.card.vals, "send")).some((x) => x.code === "empty_card" || x.code === "no_cards")) e.card = "empty";
    }
    return e;
  }, [d, others]);
  const errors = useMemo(() => ({ ...(tried ? found : {}), ...refused }), [tried, found, refused]);
  const wrong = Object.keys(errors).length;

  const preview = useMemo(() => (d?.type === "card" ? flex.fill(d.card, d.card.vals, "ghost") : null), [d?.type, d?.card]);
  const ghost = useMemo(() => !!preview && /"_(g|none)":1/.test(JSON.stringify(preview)), [preview]);
  useSpot(chat, spot, preview);
  const closePhone = useCallback(() => setPhone(false), []);

  if (failed) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("gp_load_fail")}</p>
        <Button onClick={load}>{c("retry")}</Button>
      </div>
    );
  }
  if (!d) return <PageSkeleton />;
  if (id && !row) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("kw_x_KEYWORD_GONE")}</p>
        <Button onClick={() => navigate("/login/keyword")}>{c("kw_all")}</Button>
      </div>
    );
  }

  const change = (patch) => {
    setRefused({});
    setD((old) => ({ ...old, ...(typeof patch === "function" ? patch(old) : patch) }));
  };
  const setVals = (fn) => {
    setView("chat");
    change((old) => ({ card: { ...old.card, vals: fn(old.card.vals) } }));
  };

  // ─── choosing a design ───
  const pickText = () => {
    change({ type: "text" });
    setPicking(false);
  };
  const pickDesign = (x) => {
    setPicking(false);
    setView("chat");
    if (d.card) kept.current.set(d.own ? "own" : d.templateId, d.card);
    if (d.card && d.templateId === x.id && sameDesign(d.card, x.card)) return change({ type: "card" });
    // The design stored with this keyword comes back as it was, as long as the template is still the same.
    const own = kept.current.get("own");
    const back = row?.cardTemplateId === x.id && sameDesign(own, x.card) ? own : null;
    const to = { name: x.name, ...x.card };
    return change({ type: "card", templateId: x.id, own: !!back, card: { ...to, vals: switchCard(d.card, to, theme, (back || kept.current.get(x.id))?.vals) } });
  };

  // ─── saving ───
  // Brings the first problem into view. After the next paint, as the form may just be opening.
  const stop = (e) => {
    const first = Object.keys(e)[0];
    if (d.type) setPicking(false);
    setPhone(false);
    setTimeout(() => {
      if (first === "type") page.current?.querySelector(".lb-kw-pick")?.scrollIntoView({ block: "center" });
      else if (first === "kw" || first === "text") focusIn(page.current, first);
      else form.current?.focus(first);
    }, 50);
  };
  const save = async () => {
    if (saving) return null;
    setTried(true);
    if (Object.keys(found).length) {
      stop(found);
      return null;
    }
    const base = { keyword: flex.tidy(d.keyword), status: d.on ? 0 : 1, type: d.type };
    const data =
      d.type === "text"
        ? { ...base, content: d.text.trim() }
        : { ...base, alt_text: d.alt.trim(), vals: d.card.vals, ...(d.own ? { keepCard: true } : { templateId: d.templateId }) };
    const { body, multipart } = packUploads(data, files.current);
    const api = multipart ? apiForm : apiauth;
    setSaving(true);
    try {
      const res = id ? await api.put(`api/keyword/updateKeyword/me/${id}`, body) : await api.post("api/keyword/addKeyword", body);
      OpenNotification({ message: c("kw_did_save"), type: 1 });
      reload();
      return res.data.id;
    } catch (err) {
      const { code, fields, problems } = err.response?.data || {};
      const word = { KEYWORD_EMPTY: "empty", KEYWORD_RESERVED: "reserved", KEYWORD_TAKEN: "taken" }[code];
      const at = word ? { kw: word } : fields;
      if (at) {
        setRefused(at);
        stop(at);
      } else {
        OpenNotification({ message: c(KNOWN.includes(code) ? `kw_x_${code}` : "gp_fail"), description: code === "LINE_LIMIT" ? (problems || []).join(" · ") : "", type: 4, duration: 6 });
        if (code === "TEMPLATE_GONE") setPicking(true);
      }
      return null;
    } finally {
      setSaving(false);
    }
  };
  const saveAndList = async () => {
    const done = await save();
    if (done) navigate("/login/keyword", { state: { at: done } });
  };
  const leave = async () => {
    if (dirty && !(await ask({ title: c("kw_leave_t"), text: c("kw_leave_p"), confirmButtonText: c("gp_leave_ok"), cancelButtonText: c("gp_leave_no") }))) return;
    navigate("/login/keyword", { state: { at: id } });
  };
  const cast = async () => {
    let now = id;
    if (dirty) {
      if (!(await ask({ icon: "info", title: c("kw_cast_t"), text: c("kw_cast_p"), confirmButtonText: c("kw_cast_ok"), cancelButtonText: c("gp_leave_no") }))) return;
      now = await save();
    }
    if (now) navigate("/login/broadcast/create", { state: { keywordId: now } });
  };

  // ─── the form and the phone follow each other ───
  const typeWord = (v) => {
    setCut(flex.hasEmoji(v));
    change({ keyword: flex.noHidden(flex.noEmoji(v)) });
  };
  const onFocus = (e) => {
    const at = e.target.closest("[data-ref]")?.dataset.ref || null;
    setSpot(at);
    if (at) setView(at === "alt" ? "list" : "chat");
  };
  const onPart = (e) => {
    const at = e.target.closest("[data-r]")?.dataset.r;
    if (!at) return;
    setPhone(false);
    form.current?.focus(at);
  };
  const onTab = (i) => {
    setView("chat");
    requestAnimationFrame(() => {
      const rail = chat.current?.querySelector(".lb-fx-rail");
      const to = rail?.children[i];
      if (to) rail.scrollTo({ left: to.offsetLeft - rail.children[0].offsetLeft, behavior: "smooth" });
    });
  };

  const choosing = !d.type || picking;
  const word = d.keyword.trim();
  const casts = row?.broadcasts || [];
  const auto = d.type === "card" ? flex.autoAlt(d.card, d.card.vals) : flex.oneLine(d.text);

  return (
    <div ref={page}>
      <div className="lb-kw-top">
        <button type="button" className="lb-gp-back" onClick={leave}>
          <LeftOutlined />
          {c("kw_all")}
        </button>
        {id && hasFeature("broadcast") && (
          <Button icon={<NotificationOutlined />} disabled={locked || saving} onClick={cast}>
            {c("kw_cast")}
          </Button>
        )}
      </div>
      {casts.length > 0 && (
        <p className="lb-kw-uses">
          <NotificationOutlined aria-hidden="true" />
          <span>{castsText(c, lang, casts, "kw_uses_one", "kw_uses_many")}</span>
        </p>
      )}

      <div className="lb-gp lb-kw">
        <div className="lb-gp-left" onFocus={onFocus}>
          <section className="lb-panel lb-kw-part">
            <div className="lb-kw-part-top">
              <h3>{c("kw_when")}</h3>
              <label className="lb-gp-onoff">
                <Switch checked={d.on} disabled={locked} onChange={(on) => change({ on })} />
                {c(d.on ? "kw_is_on" : "kw_is_off")}
              </label>
            </div>
            <div className="lb-kw-word">
              <label className="lb-cf-l" htmlFor="kw-word">
                <span>{c("kw_word")}</span>
                <small className="num">
                  {d.keyword.length}/{KW_MAX}
                </small>
              </label>
              <Input
                id="kw-word"
                data-ref="kw"
                size="large"
                maxLength={KW_MAX}
                value={d.keyword}
                disabled={locked}
                autoComplete="off"
                placeholder={c("kw_word_ph")}
                status={errors.kw ? "error" : ""}
                aria-invalid={!!errors.kw}
                aria-describedby="kw-note"
                onChange={(e) => typeWord(e.target.value)}
                onBlur={() => setD((old) => ({ ...old, keyword: flex.tidy(old.keyword) }))}
              />
            </div>
            <Err>{errors.kw && c(`kw_e_${errors.kw}`, { what: c(systemWord(d.keyword) === "kw_sys_bonus" ? "kw_w_bonus" : "kw_w_promo") })}</Err>
            <p id="kw-note" className={`lb-gp-hint${cut ? " is-warn" : ""}`} role="status">
              {c(cut ? "kw_word_cut" : "kw_word_note")}
            </p>
            {/* A card comes with a notification line; a text message is its own. */}
            {!choosing && d.type === "card" && (
              <div className="lb-kw-alt">
                <div className="lb-kw-alt-field">
                  <label className="lb-cf-l" htmlFor="kw-alt">
                    <span>{c("kw_alt")}</span>
                    <small className="num">
                      {d.alt.length}/{ALT_MAX}
                    </small>
                  </label>
                  <Input
                    id="kw-alt"
                    data-ref="alt"
                    maxLength={ALT_MAX}
                    value={d.alt}
                    disabled={locked}
                    autoComplete="off"
                    placeholder={auto || c("kw_alt_ph")}
                    onChange={(e) => change({ alt: flex.noHidden(e.target.value) })}
                  />
                </div>
                <p className="lb-gp-hint">{c("kw_alt_p")}</p>
              </div>
            )}
          </section>

          <section className="lb-panel lb-kw-part">
            <div className="lb-kw-part-top">
              <h3>{c("kw_with")}</h3>
              {choosing && <p>{c("kw_with_p")}</p>}
            </div>
            {choosing ? (
              <>
                <div className="lb-kw-pick">
                  <button type="button" aria-pressed={d.type === "text"} disabled={locked} onClick={pickText}>
                    <TextThumb text={c("kw_text_demo")} />
                    <b>
                      {c("kw_text")}
                      {d.type === "text" && <CheckOutlined />}
                    </b>
                    <small>{c("kw_text_p", { n: TEXT_MAX })}</small>
                  </button>
                  {templates.map((x) => {
                    const on = d.type === "card" && d.templateId === x.id;
                    return (
                      <button key={x.id} type="button" aria-pressed={on} disabled={locked} onClick={() => pickDesign(x)}>
                        <Design t={x} theme={theme} />
                        <b>
                          {x.name}
                          {on && <CheckOutlined />}
                        </b>
                        <small>{x.detail}</small>
                      </button>
                    );
                  })}
                </div>
                <Err>{errors.type && c("kw_e_type")}</Err>
                {d.type && (
                  <Button className="lb-kw-keep" onClick={() => setPicking(false)}>
                    {c("kw_keep")}
                  </Button>
                )}
              </>
            ) : (
              <div className="lb-kw-chosen">
                {d.type === "text" ? <TextThumb text={c("kw_text_demo")} /> : <CardThumb card={d.card} vals={{ colors: d.card.vals.colors }} mode="demo" />}
                <div>
                  <b>{d.type === "text" ? c("kw_text") : d.card.name}</b>
                  <p>{d.type === "text" ? c("kw_text_p", { n: TEXT_MAX }) : templates.find((x) => x.id === d.templateId)?.detail}</p>
                </div>
                <Button disabled={locked} onClick={() => setPicking(true)}>
                  {c("kw_repick")}
                </Button>
              </div>
            )}
          </section>

          {!choosing && d.type === "text" && (
            <section className="lb-panel lb-kw-part">
              <label className="lb-cf-l" htmlFor="kw-text">
                <span>{c("kw_text_l")}</span>
                <small className="num">
                  {d.text.length}/{TEXT_MAX}
                </small>
              </label>
              <Input.TextArea
                id="kw-text"
                data-ref="text"
                maxLength={TEXT_MAX}
                value={d.text}
                disabled={locked}
                autoSize={{ minRows: 4, maxRows: 14 }}
                status={errors.text ? "error" : ""}
                aria-invalid={!!errors.text}
                onChange={(e) => change({ text: flex.noHidden(e.target.value) })}
              />
              <Err>{errors.text && c("kw_e_text")}</Err>
            </section>
          )}
          {!choosing && d.type === "card" && (
            <>
              <section className="lb-panel lb-kw-part">
                <div className="lb-kw-part-top">
                  <h3>{c("kw_fill")}</h3>
                  <p>{c("kw_fill_p")}</p>
                </div>
                <CardForm ref={form} card={d.card} vals={d.card.vals} errors={errors} onChange={setVals} files={files.current} words={words} onTab={onTab} disabled={locked} />
                <Err>{errors.card && c("kw_x_CARD_EMPTY")}</Err>
              </section>
              {Object.values(d.card.colors || {}).some((x) => x.on) && (
                <section className="lb-panel lb-kw-part">
                  <div className="lb-kw-part-top">
                    <h3>{c("kw_colors")}</h3>
                    <p>{c("kw_colors_p")}</p>
                  </div>
                  <CardColors card={d.card} vals={d.card.vals} theme={theme} onChange={setVals} disabled={locked} />
                </section>
              )}
            </>
          )}

          {d.type && (
            <div className="lb-panel lb-kw-bar">
              <p className={wrong ? "is-bad" : ""} role="status">
                {wrong ? c("kw_bad", { n: wrong }) : dirty ? c("kw_unsaved") : ""}
              </p>
              <Button className="lb-gp-see" icon={<MobileOutlined />} onClick={() => setPhone(true)}>
                {c("kw_preview")}
              </Button>
              <Button onClick={leave}>{c("gp_cancel")}</Button>
              <Button type="primary" loading={saving} disabled={locked} onClick={saveAndList}>
                {c("kw_save")}
              </Button>
            </div>
          )}
        </div>

        <PhonePanel
          title={c("kw_on_phone")}
          action={<Seg label={c("kw_on_phone")} value={view} options={[["chat", t("cmp_view_chat")], ["list", t("cmp_view_list")]]} onChange={setView} />}
          note={c(view === "list" ? "kw_note_alt" : ghost ? "kw_note_ghost" : "kw_note")}
          open={phone}
          onClose={closePhone}
        >
          {view === "list" ? (
            <ChatList t={t} icon={imgUrl(owner?.img_icon)} account={owner?.name} clock={dayjs().format("HH:mm")} alt={flex.oneLine(d.alt) || auto || word || c("kw_alt")} />
          ) : (
            <>
              <ChatTop owner={owner} />
              <div className={`lb-ph-chat${d.type === "card" ? " is-edit" : ""}`} ref={chat} onClick={onPart}>
                <span className={`lb-gp-me${word ? "" : " is-ghost"}`}>{word || c("kw_word")}</span>
                {!d.type && <div className="lb-kw-sys">{c("kw_pick_first")}</div>}
                {d.type && (
                  <BotSays owner={owner}>
                    {preview ? <FlexView contents={preview} /> : <div className={`lb-ph-bub${d.text.trim() ? "" : " is-hint"}`}>{d.text.trim() || c("kw_text_ph")}</div>}
                  </BotSays>
                )}
              </div>
              <div className="lb-ph-input">Aa</div>
            </>
          )}
        </PhonePanel>
      </div>
    </div>
  );
}
