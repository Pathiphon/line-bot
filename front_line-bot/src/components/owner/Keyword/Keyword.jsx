import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Input, Switch } from "antd";
import { DeleteOutlined, EditOutlined, MobileOutlined, NotificationOutlined, PlusOutlined, SearchOutlined, SendOutlined } from "@ant-design/icons";
import apiauth from "../../../config/owner/apiauth";
import { getLimit, hasFeature } from "../../../config/owner/subscriptionLimits";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import copyText from "../../../ui/copyText";
import { limitTone } from "../../../ui/format";
import { overPlanIds, OverPlanNote } from "../../../ui/overPlan";
import { readOnly } from "../../../ui/PageToolbar";
import { PageSkeleton } from "../../../ui/Skeleton";
import flex from "../../../ui/flex/flexCard";
import { moveTo } from "../Game/gameLib";
import { BotSays, ChatTop, Grip, PhonePanel, SortList, SortRow } from "../Game/parts";
import { useOwnerStatus } from "../panel/useOwnerStatus";
import { Answer, AnswerThumb, Design, isCard } from "./Answer";
import { ask, castsText, findWord, KW_MAX, systemWord } from "./keywordLib";
import "./keyword.css";

// /login/keyword: the words the bot answers, and a chat to try them in.

const readable = (url) => {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
};

export default function Keyword() {
  const { c, lang } = useCopy();
  const navigate = useNavigate();
  const came = useLocation().state?.at; // the keyword just edited: the chat opens with it
  const { reload } = useOwnerStatus();
  const locked = readOnly();
  const limit = getLimit("keyword_limit");
  const canCast = hasFeature("broadcast");

  const [list, setList] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [owner, setOwner] = useState(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const [log, setLog] = useState([]); // the chat: { me } | { k } | { sys, make }
  const [at, setAt] = useState(null); // the keyword the chat shows
  const [typed, setTyped] = useState("");
  const [phone, setPhone] = useState(false);
  const chat = useRef(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [rows, designs, shop] = await Promise.all([
        apiauth.get("api/keyword/allKeyword/me"),
        apiauth.get("api/keyword/templates"),
        apiauth.get("api/game_provider/previewOwner"),
      ]);
      setTemplates(designs.data);
      setOwner(shop.data);
      setList(rows.data);
      const first = rows.data.find((k) => k.id === came) || rows.data[0];
      setLog(first ? [{ me: first.keyword }, first.status === 0 ? { k: first } : { sys: "kw_sys_closed" }] : []);
      setAt(first?.id ?? null);
    } catch {
      setFailed(true);
    }
  }, [came]);
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [log, phone]);
  const closePhone = useCallback(() => setPhone(false), []);

  if (failed) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("gp_load_fail")}</p>
        <Button onClick={load}>{c("retry")}</Button>
      </div>
    );
  }
  if (!list) return <PageSkeleton />;

  const oops = () => OpenNotification({ message: c("gp_fail"), type: 4 });
  const full = limit > 0 && list.length >= limit;
  const over = overPlanIds(list, limit);
  const find = q.trim().toLowerCase();
  const sum = (k) => `${isCard(k) ? k.card.name : c("kw_text")} · ${k.content}`;
  const shown = list.filter((k) => `${k.keyword} ${sum(k)}`.toLowerCase().includes(find));

  // ─── the bot, answering as the server does ───
  const tell = (text) => {
    const said = text.trim();
    if (!said) return;
    const k = findWord(list, said);
    let says;
    if (flex.hasEmoji(said)) says = { sys: "kw_sys_emoji" };
    else if (systemWord(said)) says = { sys: systemWord(said) };
    else if (!k) says = { sys: "kw_sys_none", make: flex.tidy(said).slice(0, KW_MAX).trim() };
    else if (k.status !== 0) says = { sys: "kw_sys_closed" };
    else says = over.includes(k.id) ? { sys: "kw_sys_over" } : { k };
    setAt(k?.id ?? null);
    setLog((old) => [...old.slice(-30), { me: said }, says]);
  };
  const tap = async (a) => {
    if (a.type === "message") return tell(a.text);
    if (a.type === "clipboard") return (await copyText(a.clipboardText)) && OpenNotification({ message: c("kw_tap_copy", { text: a.clipboardText }), type: 1 });
    return OpenNotification({ message: a.uri?.startsWith("tel:") ? c("kw_tap_tel", { text: a.uri.slice(4) }) : c("kw_tap_open", { text: readable(a.uri) }), type: 2 });
  };
  const onTap = (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    tap(JSON.parse(el.dataset.act));
  };

  // ─── the list ───
  const patch = (id, v) => setList((rows) => rows.map((k) => (k.id === id ? { ...k, ...v } : k)));
  const setOpen = async (k, on) => {
    patch(k.id, { status: on ? 0 : 1 });
    try {
      await apiauth.put(`api/keyword/updateStatusOwnerKeyword/${k.id}`, { status: on ? 0 : 1 });
    } catch {
      patch(k.id, { status: on ? 1 : 0 });
      oops();
    }
  };
  const move = async (from, to) => {
    const was = list;
    const now = moveTo(list, from, to).map((k, i) => ({ ...k, order: i + 1 }));
    setList(now);
    try {
      await apiauth.put("api/keyword/updateOrderOwnerKeyword", now.map(({ id, order }) => ({ id, order })));
    } catch {
      setList(was);
      oops();
    }
  };
  const remove = async (k) => {
    const casts = k.broadcasts || [];
    const ok = await ask({
      title: c("kw_del_t", { name: k.keyword }),
      text: casts.length ? castsText(c, lang, casts, "kw_del_cast", "kw_del_casts") : c("kw_del_p"),
      confirmButtonColor: "#e5484d",
      confirmButtonText: c("kw_del_ok"),
      cancelButtonText: c("gp_cancel"),
    });
    if (!ok) return;
    try {
      await apiauth.delete(`api/keyword/deleteKeyword/${k.id}`);
      setList((rows) => rows.filter((x) => x.id !== k.id));
      setLog([]);
      setAt(null);
      OpenNotification({ message: c("kw_did_del"), type: 1 });
      reload();
    } catch {
      oops();
    }
  };
  const create = (state) => navigate("/login/keyword/new", { state });
  const play = (k) => {
    tell(k.keyword);
    setPhone(true);
  };

  return (
    <div className="lb-gp lb-kw">
      <div className="lb-gp-left">
        <p className="lb-gp-lead">{c("kw_lead")}</p>
        <section className="lb-panel" aria-label={c("nav_keywords")}>
          <div className="lb-gp-tools">
            <span className={`lb-ptool-meter tone-${limitTone(list.length, limit)}`}>
              <span>{c("nav_keywords")}</span>
              <b className="num">
                {list.length} / {limit}
              </b>
            </span>
            {list.length > 0 && (
              <>
                <div className="lb-gp-find">
                  <Input allowClear prefix={<SearchOutlined />} value={q} onChange={(e) => setQ(e.target.value)} placeholder={c("kw_find")} aria-label={c("kw_find")} />
                </div>
                <Button className="lb-gp-see" icon={<MobileOutlined />} onClick={() => setPhone(true)}>
                  {c("kw_see")}
                </Button>
              </>
            )}
            <Button type="primary" className="lb-kw-new" icon={<PlusOutlined />} disabled={full || locked} onClick={() => create()}>
              {c("kw_add")}
            </Button>
          </div>
          {(over.length > 0 || full) && (
            <div className="lb-kw-note">
              <OverPlanNote>{over.length > 0 ? c("kw_over", { n: over.length, limit }) : c("kw_full", { limit })}</OverPlanNote>
            </div>
          )}

          {list.length > 0 ? (
            <div className="lb-kw-rows" data-sortlist>
              {shown.length === 0 && <p className="lb-gp-none">{c("kw_none")}</p>}
              <SortList ids={shown.map((k) => k.id)} onMove={move}>
                {shown.map((k) => {
                  const i = list.indexOf(k);
                  const still = !!find || locked || list.length < 2;
                  return (
                    <SortRow key={k.id} id={k.id} disabled={still} className={`lb-kw-row${k.status === 0 ? "" : " is-off"}${at === k.id ? " is-picked" : ""}`}>
                      {({ handle }) => (
                        <>
                          <button type="button" className="lb-gp-link" aria-label={c("kw_play", { name: k.keyword })} onClick={() => play(k)} />
                          <Grip {...handle} id={k.id} name={k.keyword} number={i + 1} index={i} count={list.length} onMove={move} disabled={still} />
                          <AnswerThumb k={k} />
                          <div className="lb-kw-t">
                            <b>{k.keyword}</b>
                            <span>{sum(k)}</span>
                            {over.includes(k.id) && <small>{c("kw_row_over")}</small>}
                          </div>
                          <Switch checked={k.status === 0} disabled={locked} onChange={(on) => setOpen(k, on)} aria-label={c("kw_on", { name: k.keyword })} />
                          <div className="lb-kw-acts">
                            {canCast && (
                              <Button icon={<NotificationOutlined />} disabled={locked} onClick={() => navigate("/login/broadcast/create", { state: { keywordId: k.id } })}>
                                {c("kw_cast")}
                              </Button>
                            )}
                            <Button icon={<EditOutlined />} onClick={() => navigate(`/login/keyword/edit/${k.id}`)}>
                              {c("kw_edit")}
                            </Button>
                            <Button type="text" danger icon={<DeleteOutlined />} disabled={locked} aria-label={c("kw_del", { name: k.keyword })} onClick={() => remove(k)} />
                          </div>
                        </>
                      )}
                    </SortRow>
                  );
                })}
              </SortList>
            </div>
          ) : (
            <div className="lb-kw-start">
              <h3>{c("kw_start_t")}</h3>
              <p>{c("kw_start_p")}</p>
              <div className="lb-kw-pick is-three">
                {templates.slice(0, 3).map((t) => (
                  <button key={t.id} type="button" disabled={locked} onClick={() => create({ templateId: t.id })}>
                    <Design t={t} theme={owner?.theme_color} />
                    <b>{t.name}</b>
                    <small>{t.detail}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <PhonePanel title={c("kw_try")} note={c("kw_try_note")} open={phone} onClose={closePhone}>
        <ChatTop owner={owner} />
        <div className="lb-ph-chat is-log" ref={chat} onClick={onTap} onKeyDown={onTap}>
          {log.length === 0 && <div className="lb-kw-sys">{c("kw_try_hint")}</div>}
          {log.map((m, i) => {
            if (m.me) {
              return (
                <span key={i} className="lb-gp-me">
                  {m.me}
                </span>
              );
            }
            if (m.k) {
              return (
                <BotSays key={i} owner={owner}>
                  <Answer k={m.k} live />
                </BotSays>
              );
            }
            return (
              <div key={i} className="lb-kw-sys">
                {c(m.sys)}
                {m.make && !full && !locked && (
                  <button type="button" onClick={() => create({ keyword: m.make })}>
                    {c("kw_make")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <form
          className="lb-kw-type"
          onSubmit={(e) => {
            e.preventDefault();
            tell(typed);
            setTyped("");
          }}
        >
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={c("kw_type")} aria-label={c("kw_type")} autoComplete="off" />
          <button type="submit" aria-label={c("kw_send")}>
            <SendOutlined />
          </button>
        </form>
      </PhonePanel>
    </div>
  );
}
