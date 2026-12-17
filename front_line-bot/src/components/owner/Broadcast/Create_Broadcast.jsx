import React, { useEffect, useState } from "react";
import "./broadcast.css";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button, ConfigProvider, DatePicker, Input, Modal, Select } from "antd";
import { AppstoreOutlined, ArrowLeftOutlined, GiftOutlined, MessageOutlined, PictureOutlined } from "@ant-design/icons";
import enUS from "antd/locale/en_US";
import thTH from "antd/locale/th_TH";
import dayjs from "dayjs";
import "dayjs/locale/th";
import "dayjs/locale/en";
import Swal from "sweetalert2";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import config from "../../../config/configapi";
import apiauth from "../../../config/owner/apiauth";
import apiForm from "../../../config/owner/apiForm";
import OpenNotification from "../../../Toast/OpenNotification";
import { readOnly } from "../../../ui/PageToolbar";
import TimeField from "../../../ui/TimeField";
import { radioKeys, radioTab } from "../../../ui/radioKeys";
import { useCopy } from "../../../ui/copy";
import { BODY, defaultDraft } from "./ComposerBodies";
import { altOf } from "./KeywordBody";
import PhonePreview from "./PhonePreview";
import { CARDS_PER_SEND } from "./GameSetDrawer";

// The broadcast composer: one message, when to send it, and a phone preview of what friends will see.
// /broadcast/create makes a new one (or a copy, from location.state.cloneData, or one that sends a
// keyword's answer, from location.state.keywordId); /broadcast/edit/:id
// changes one still waiting or sending daily. The server refuses an edit in the last 2 minutes before a send.

const TYPES = [
  {
    key: "text",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <path d="M4 6h16M4 11h16M4 16h10" />
      </svg>
    ),
  },
  { key: "image", icon: <PictureOutlined style={{ fontSize: 22 }} /> },
  { key: "keyword", icon: <MessageOutlined style={{ fontSize: 22 }} /> },
  { key: "promotion", icon: <GiftOutlined style={{ fontSize: 22 }} /> },
  { key: "gameTime", icon: <AppstoreOutlined style={{ fontSize: 22 }} /> },
];

// The first send of a daily broadcast: the chosen day and time, or the same time on a later day
// when that moment has already passed (the server applies the same rule).
function firstDailyRun(date, time) {
  if (!date || !time) return null;
  let at = dayjs(date).hour(dayjs(time).hour()).minute(dayjs(time).minute()).second(0).millisecond(0);
  const now = dayjs();
  while (!at.isAfter(now)) at = at.add(1, "day");
  return at;
}

// Up to `count` upcoming sends, stopping after the last allowed day.
function upcomingRuns(date, time, until, count = 3) {
  const first = firstDailyRun(date, time);
  if (!first) return [];
  const runs = [];
  for (let i = 0; i < count; i++) {
    const at = first.add(i, "day");
    if (until && at.isAfter(dayjs(until), "day")) break;
    runs.push(at);
  }
  return runs;
}

const allDrafts = () => ({
  text: defaultDraft("text"),
  image: defaultDraft("image"),
  keyword: defaultDraft("keyword"),
  promotion: defaultDraft("promotion"),
  gameTime: defaultDraft("gameTime"),
});

export default function Create_Broadcast() {
  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { c } = useCopy();
  const lang = i18n.language === "th" ? "th" : "en";
  const { id: editParam } = useParams();
  const editId = editParam ? Number(editParam) : null;

  const [lines, setLines] = useState([]);
  const [line, setLine] = useState(null);
  const [linesFailed, setLinesFailed] = useState(false);
  const [quotaFailed, setQuotaFailed] = useState(false);
  // The keyword whose "send Broadcast" was pressed: chosen already, and the way back leads there.
  const fromKeyword = (!editId && location.state?.keywordId) || null;
  const [name, setName] = useState("");
  const [cardName, setCardName] = useState(null); // the name a chosen keyword put in, until it is changed by hand
  const [type, setType] = useState(fromKeyword ? "keyword" : "text");
  const [drafts, setDrafts] = useState(() => ({ ...allDrafts(), ...(fromKeyword ? { keyword: { keywordId: fromKeyword } } : {}) }));
  const [when, setWhen] = useState("now");
  const [repeat, setRepeat] = useState("once");
  const [date, setDate] = useState(null);
  const [time, setTime] = useState(null);
  const [until, setUntil] = useState(null);
  const [view, setView] = useState("chat");
  const [confirm, setConfirm] = useState(false);
  // { used, daily, limit, dailyLimit }: slots in use (scheduled + daily), leaving out the one being edited.
  const [quota, setQuota] = useState(null);
  const [wantLine, setWantLine] = useState(null); // the LINE account of the broadcast being edited
  const [edit, setEdit] = useState(editId ? { loading: true } : null); // { loading } | { blocked: code } | {}
  const [owner, setOwner] = useState(null);
  const [sending, setSending] = useState(false);

  const later = when === "schedule";
  const daily = later && repeat === "daily";
  const data = drafts[type];
  const patch = (p) => setDrafts((d) => ({ ...d, [type]: { ...d[type], ...p } }));
  const keyword = type === "keyword" ? data.list?.find((k) => k.id === data.keywordId) : null;
  const keywordAlt = keyword ? altOf(keyword) : null;
  // A keyword brings its notification text along, unless one was written.
  const putAlt = (alt) => {
    setName(alt);
    setCardName(alt);
  };
  const onKeyword = (k) => {
    if (!name.trim() || name === cardName) putAlt(altOf(k));
  };
  const chooseType = (key) => {
    if (type === "keyword" && key !== "keyword" && name === cardName) setName("");
    setType(key);
    setView("chat");
  };

  const loadLines = async () => {
    try {
      const list = (await apiauth.get(`api/broadcast/getWebhookKeyAllinOneOwner/${ownerId}`)).data || [];
      setLines(list);
      if (list.length) setLine((cur) => cur ?? list[0]);
      setLinesFailed(false);
    } catch {
      setLinesFailed(true);
    }
  };
  const loadQuota = async () => {
    try {
      const { data } = await apiauth.get(`api/broadcast/getAllBraodcastCountOwner/${ownerId}`, { params: editId ? { exclude: editId } : {} });
      setQuota(data);
      setQuotaFailed(false);
    } catch {
      setQuotaFailed(true);
    }
  };
  useEffect(() => {
    loadLines();
    loadQuota();
    apiauth
      .get("api/broadcast/previewOwner")
      .then((res) => setOwner(res.data))
      .catch(() => setOwner({}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The account of the broadcast being edited, once the accounts have loaded.
  useEffect(() => {
    const found = wantLine && lines.find((x) => x.id === wantLine);
    if (found) setLine(found);
  }, [lines, wantLine]);

  // ─── fill the form from a broadcast: a copy from the list, or the one being edited ─────
  const fill = (rec, editing) => {
    const it = [...(rec?.broadcast_items || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];
    if (!it) return;
    setName(rec.name || "");
    if (editing) {
      setWantLine(rec.lineId);
      const at = dayjs(rec.scheduled_at);
      setWhen("schedule");
      setRepeat(rec.repeat_mode === "daily" ? "daily" : "once");
      setDate(at);
      setTime(at);
      setUntil(rec.repeat_until ? dayjs(rec.repeat_until) : null);
    }
    const hydrate = async () => {
      if (it.type === "text") {
        setDrafts((d) => ({ ...d, text: { text: it.text_message || "" } }));
        setType("text");
      } else if (it.type === "image") {
        const serverUrl = it.img_message ? `${config.API_SERVER}${it.img_message.replace(/\\/g, "/")}` : null;
        if (editing) {
          // An edit keeps the stored image unless a new one is picked.
          setDrafts((d) => ({ ...d, image: { img_message: null, keepImage: Boolean(serverUrl), previewUrl: serverUrl, fileName: it.img_message?.split(/[\\/]/).pop() } }));
          setType("image");
          return;
        }
        // A copy needs the file itself: fetch it back from the server.
        let file = null;
        if (serverUrl) {
          try {
            const blob = await (await fetch(serverUrl)).blob();
            file = new File([blob], it.img_message.split(/[\\/]/).pop() || "clone.webp", { type: blob.type || "image/webp" });
          } catch (e) {
            file = null;
          }
        }
        setDrafts((d) => ({ ...d, image: { img_message: file, previewUrl: serverUrl, fileName: file?.name } }));
        setType("image");
      } else if (it.type === "keyword") {
        setDrafts((d) => ({ ...d, keyword: { keywordId: it.keywordId ?? null, gone: !it.keywordId } }));
        setType("keyword");
      } else if (it.type === "promotion") {
        setType("promotion");
      } else if (it.type === "gameSet" || it.type === "gameTime") {
        const mine = it.type === "gameSet";
        setDrafts((d) => ({
          ...d,
          gameTime: {
            ...defaultDraft("gameTime"),
            source: mine ? "mine" : "provider",
            gameSetId: mine ? it.gameSetId ?? null : null,
            gameTimeId: mine ? null : it.gameTimeId ?? null,
            firstCard: it.first_card !== false,
          },
        }));
        setType("gameTime");
      }
    };
    hydrate();
  };

  useEffect(() => {
    if (!editId) {
      fill(location.state?.cloneData, false);
      return;
    }
    apiauth
      .get(`api/broadcast/edit/${editId}`)
      .then((res) => {
        fill(res.data, true);
        setEdit(res.data.editable ? {} : { blocked: res.data.block_code });
      })
      .catch((err) => setEdit({ blocked: err?.response?.status === 404 ? "MISSING" : "ERROR" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── what is being sent, in words ──────────────────────────────────────────
  const fmtDay = (d) => dayjs(d).locale(lang).format("D MMM YYYY");
  const fmtTime = (d) => dayjs(d).format("HH:mm");
  const gameTotal = data.pickCount ?? 0;

  const sumType = (() => {
    if (type === "text") return t("cmp_sum_text");
    if (type === "image") return t("cmp_sum_image");
    if (type === "promotion") return t("cmp_sum_promo", { n: data.promotionLength || 0 });
    if (type === "keyword") return keyword ? t("cmp_sum_keyword", { name: keyword.keyword, interpolation: { escapeValue: false } }) : t("cmp_sum_keyword_none");
    if (!data.pickName) return t("cmp_sum_game_none");
    const games = gameTotal > CARDS_PER_SEND ? t("cmp_sum_random", { k: CARDS_PER_SEND, n: gameTotal }) : t("gs_games_count", { n: gameTotal });
    return t("cmp_sum_game", { name: data.pickName, cards: (data.firstCard !== false ? t("cmp_sum_fc") : "") + games, interpolation: { escapeValue: false } });
  })();

  const sumWhen = (() => {
    if (!later) return t("cmp_when_now");
    if (!date || !time) return t("cmp_when_pick");
    if (!daily) return t("cmp_when_once", { date: fmtDay(date), time: fmtTime(time) });
    const first = firstDailyRun(date, time);
    const base = t("cmp_when_daily", { time: fmtTime(time), date: fmtDay(first), interpolation: { escapeValue: false } });
    return until ? `${base} ${t("cmp_when_until", { date: fmtDay(until) })}` : base;
  })();

  const sendAt = later && date && time ? (daily ? firstDailyRun(date, time) : dayjs(date).hour(dayjs(time).hour()).minute(dayjs(time).minute())) : dayjs();
  const nextRuns = daily ? upcomingRuns(date, time, until) : [];

  let note = t("cmp_note_default");
  if (type === "gameTime" && gameTotal > CARDS_PER_SEND) note = t("cmp_note_random", { k: CARDS_PER_SEND, n: gameTotal });
  else if (type === "gameTime" && data.source === "mine" && data.gameSetId) note = t("cmp_note_mine");
  else if (keyword?.type === "card" && view === "chat") note = c("bk_tap");

  // ─── checks, then the payload the server has always taken ─────────────────
  const problem = () => {
    if (!line) return t("cmp_need_account");
    if (!name.trim()) return t("input_notify_message");
    if (type === "text" && !data.text?.trim()) return t("insert_txt");
    if (type === "image" && !data.img_message && !data.keepImage) return t("insert_img");
    if (type === "keyword" && !data.keywordId) return c("bk_choose");
    if (type === "promotion" && !(data.promotionLength > 0)) return t("no_promotion");
    if (type === "gameTime" && data.source === "mine" && !data.gameSetId) return t("gs_pick_set");
    if (type === "gameTime" && data.source !== "mine" && !data.gameTimeId) return t("select_set_game");
    if (later && (!date || !time)) return t("insert_date_time");
    if (daily && until && firstDailyRun(date, time)?.isAfter(dayjs(until), "day")) return t("bc_end_before_start");
    if (!daily && later && dayjs(date).hour(dayjs(time).hour()).minute(dayjs(time).minute()).isBefore(dayjs())) return t("cmp_past_time");
    return null;
  };

  const message = () => {
    if (type === "text") return { type: "text", text: data.text };
    if (type === "image") return { type: "image", img_message: data.img_message, keepImage: !data.img_message && Boolean(data.keepImage) };
    if (type === "keyword") return { type: "keyword", keywordId: data.keywordId };
    if (type === "promotion") return { type: "promotion" };
    if (data.source === "mine") return { type: "gameSet", gameSetId: data.gameSetId, firstCard: data.firstCard !== false };
    return { type: "gameTime", gameTimeId: data.gameTimeId, firstCard: data.firstCard !== false };
  };

  const review = () => {
    const p = problem();
    if (p) return OpenNotification({ message: p, type: 3 });
    setConfirm(true);
  };

  const send = async () => {
    const msg = message();
    const scheduledAt = later ? dayjs(date).hour(dayjs(time).hour()).minute(dayjs(time).minute()).second(0).toISOString() : null;
    const form = new FormData();
    form.append("broadcastType", later ? "schedule" : "now");
    form.append("repeat", daily ? "daily" : "once");
    form.append("repeatUntil", daily && until ? dayjs(until).format("YYYY-MM-DD") : "");
    form.append("name", name.trim());
    form.append("broadcastId", null);
    form.append("scheduledAt", scheduledAt);
    form.append("messages", JSON.stringify([msg]));
    form.append("selectLine", JSON.stringify(line));
    if (msg.type === "image" && msg.img_message) form.append("img_message_0", msg.img_message);

    setSending(true);
    Swal.fire({ title: `${t("loading")}`, allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.showLoading() });
    const request = editId ? apiForm.put(`api/broadcast/edit/${editId}`, form) : apiForm.post(`api/broadcast/addBroadcastOwner/${ownerId}`, form);
    const ok = await request
      .then(() => {
        OpenNotification({ message: `${t(editId ? "cmp_edit_saved" : daily ? "bc_daily_saved" : "finish")}`, type: 1 });
        return true;
      })
      .catch((err) => {
        const res = err?.response;
        const code = res?.data?.code;
        if (res?.status === 409) {
          // Too close to its send, or already gone out: nothing to do here any more.
          setEdit({ blocked: code });
          OpenNotification({ message: `${t(code === "BROADCAST_SENDING" ? "cmp_edit_sending" : "cmp_edit_done")}`, type: 3 });
          return null;
        }
        if (res?.status === 405 && code) {
          setQuota((q) => ({ ...q, used: res.data.used, daily: res.data.daily, limit: res.data.limit, dailyLimit: res.data.dailyLimit }));
          OpenNotification({ message: `${t(code === "BROADCAST_DAILY_LIMIT" ? "cmp_daily_full" : "cmp_limit_full", { used: res.data.used, limit: code === "BROADCAST_DAILY_LIMIT" ? res.data.dailyLimit : res.data.limit })}`, type: 3 });
          return null;
        }
        if (code === "KEYWORD_GONE") {
          // Deleted since it was chosen: back to choosing.
          patch({ list: data.list?.filter((k) => k.id !== data.keywordId), keywordId: null, gone: true });
          OpenNotification({ message: `${t("bc_err_keyword_gone")}`, description: c("bk_choose"), type: 3, duration: 8 });
          return null;
        }
        if (code === "PLAN_CONTENT") {
          OpenNotification({ message: `${t("bc_err_plan_content")}`, description: t("bc_err_plan_content_do"), type: 3, duration: 8 });
          return null;
        }
        if (code === "LINE_LIMIT") {
          // The server checked the message against LINE's limits before sending: list what to fix.
          const problems = res.data.problems?.length ? res.data.problems : [res.data.message];
          OpenNotification({
            message: `${t("bc_err_limit")}`,
            description: (
              <ul className="lb-limit-list">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            ),
            type: 3,
            duration: 10,
          });
          // Checked before saving: stay on the form. Refused on an immediate send: it is in Failed now.
          return res.data.saved && !editId ? false : null;
        }
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
        // A refused request (bad input) stays on the form; a failed send is in the Failed tab.
        return (res?.status ?? 500) >= 500 && !editId ? false : null;
      });
    Swal.close();
    setSending(false);
    setConfirm(false);
    if (ok === null) return;
    if (!ok) navigate("/login/broadcast/failed");
    else if (daily) navigate("/login/broadcast");
    else if (later || editId) navigate("/login/broadcast/pending");
    else navigate("/login/broadcast/sent");
  };

  // A new broadcast needs a free slot; a daily one also a free daily slot. An edit already holds its slot.
  const slotFull = Boolean(quota) && !editId && quota.used >= quota.limit;
  const dailyFull = Boolean(quota) && daily && quota.daily >= quota.dailyLimit;
  const editBlocked = Boolean(edit?.loading || edit?.blocked);
  const blocked = slotFull || dailyFull || editBlocked || readOnly();
  const barProblem = (() => {
    if (edit?.loading) return t("cmp_edit_loading");
    if (edit?.blocked) return t(edit.blocked === "BROADCAST_SENDING" ? "cmp_edit_sending" : edit.blocked === "MISSING" ? "cmp_edit_missing" : edit.blocked === "BROADCAST_DONE" ? "cmp_edit_done" : "an_error_occurred");
    if (slotFull) return t("cmp_limit_full", { used: quota.used, limit: quota.limit });
    if (dailyFull) return quota.dailyLimit > 0 ? t("cmp_daily_full", { limit: quota.dailyLimit }) : t("cmp_daily_none");
    return null;
  })();
  // What the confirm dialog says about the quota.
  const quotaRows = (() => {
    if (!quota) return [];
    const rows = [];
    if (!editId && later) rows.push([t("cmp_q_slots"), `${quota.used + 1} / ${quota.limit}`]);
    if (daily) rows.push([t("cmp_q_daily"), `${quota.daily + 1} / ${quota.dailyLimit}`]);
    if (!rows.length) rows.push([editId ? t("cmp_q_edit_free") : t("cmp_q_now_free"), null]);
    if (type === "keyword") rows.push([c("bk_quota"), null]);
    return rows;
  })();
  const home = fromKeyword ? "/login/keyword" : "/login/broadcast";
  const Body = BODY[type];
  const account = line?.account_name || "—";

  const pickLater = () => {
    setWhen("schedule");
    if (!date) setDate(dayjs());
  };

  return (
    <ConfigProvider locale={lang === "th" ? thTH : enUS}>
      <div className="lb-cmp">
        <Link to={home} className="lb-cmp-back">
          <ArrowLeftOutlined />
          {fromKeyword ? c("kw_all") : t("cmp_back")}
        </Link>

        <div className="lb-cmp-grid">
          <div className="lb-cmp-main">
            <div className="lb-cmp-account">
              <span id="cmp-acc-l">{t("cmp_from")}</span>
              <Select
                aria-labelledby="cmp-acc-l"
                style={{ width: 220 }}
                value={line?.id}
                onChange={(id) => setLine(lines.find((x) => x.id === id))}
                options={lines.map((x) => ({ value: x.id, label: x.account_name }))}
              />
              <span className="lb-cmp-dim">{t("cmp_to_all")}</span>
            </div>
            {linesFailed && (
              <p className="lb-cmp-full" role="alert">
                {c("bc_lines_fail")}{" "}
                <button type="button" className="lb-cmp-linkbtn" onClick={loadLines}>
                  {c("bc_lines_retry")}
                </button>
              </p>
            )}

            <section className="lb-cmp-panel">
              <div className="lb-cmp-ph">
                <h2>
                  <label htmlFor="cmp-alt">{t("notify_message")}</label>
                </h2>
                <span>{t("cmp_alt_sub")}</span>
              </div>
              <div className="lb-cmp-pb">
                <Input
                  id="cmp-alt"
                  style={{ maxWidth: 560 }}
                  value={name}
                  maxLength={30}
                  placeholder={t("cmp_alt_ph")}
                  onChange={(e) => setName(e.target.value)}
                  suffix={<span className="num lb-cmp-dim">{name.length}/30</span>}
                />
                <p className="lb-cmp-help">
                  {keywordAlt && name === keywordAlt ? (
                    c("bk_alt_from")
                  ) : keywordAlt ? (
                    <button type="button" className="lb-cmp-linkbtn" onClick={() => putAlt(keywordAlt)}>
                      {c("bk_alt_use", { text: keywordAlt })}
                    </button>
                  ) : (
                    t("cmp_alt_help")
                  )}{" "}
                  ·{" "}
                  <button type="button" className="lb-cmp-linkbtn" onClick={() => setView("list")}>
                    {t("cmp_alt_see")}
                  </button>
                </p>
              </div>
            </section>

            <section className="lb-cmp-panel">
              <div className="lb-cmp-ph">
                <h2>{t("cmp_message")}</h2>
                <span>{t("cmp_one_message")}</span>
              </div>
              <div className="lb-cmp-pb lb-cmp-stack" style={{ gap: 20 }}>
                <div className="lb-cmp-types-w">
                  <div role="radiogroup" aria-label={t("cmp_message_type")} onKeyDown={radioKeys} className="lb-cmp-types">
                    {TYPES.map(({ key, icon }) => (
                      <button key={key} type="button" role="radio" aria-checked={type === key} tabIndex={radioTab(type === key)} className={`lb-cmp-tile${type === key ? " is-on" : ""}`} onClick={() => chooseType(key)}>
                        {icon}
                        <span className="lb-cmp-tile-title">{t(`cmp_type_${key}`)}</span>
                        <span className="lb-cmp-tile-desc">{t(`cmp_type_${key}_desc`)}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <Body key={type} t={t} data={data} onPatch={patch} {...(type === "keyword" ? { later, onPick: onKeyword } : {})} />
              </div>
            </section>

            <section className="lb-cmp-panel">
              <div className="lb-cmp-ph">
                <h2>{t("cmp_when")}</h2>
                <span>{t("cmp_tz")}</span>
              </div>
              <div className="lb-cmp-pb lb-cmp-stack" style={{ gap: 16 }}>
                <div role="radiogroup" aria-label={t("cmp_when")} onKeyDown={radioKeys} className="lb-cmp-whens">
                  <button type="button" role="radio" aria-checked={!later} tabIndex={radioTab(!later)} className={`lb-cmp-tile${!later ? " is-on" : ""}`} onClick={() => setWhen("now")}>
                    <span className="lb-cmp-tile-title">{t("broadcast_now")}</span>
                    <span className="lb-cmp-tile-desc">{t("cmp_now_desc")}</span>
                  </button>
                  <button type="button" role="radio" aria-checked={later} tabIndex={radioTab(later)} className={`lb-cmp-tile${later ? " is-on" : ""}`} onClick={pickLater}>
                    <span className="lb-cmp-tile-title">{t("schedule_broadcast")}</span>
                    <span className="lb-cmp-tile-desc">{t("cmp_later_desc")}</span>
                  </button>
                </div>

                {later && (
                  <div className="lb-cmp-later">
                    <div>
                      <span className="lb-cmp-label" id="cmp-rep-l">
                        {t("bc_repeat_label")}
                      </span>
                      <div role="radiogroup" aria-labelledby="cmp-rep-l" onKeyDown={radioKeys} className="lb-cmp-seg">
                        <button type="button" role="radio" aria-checked={!daily} tabIndex={radioTab(!daily)} onClick={() => setRepeat("once")}>
                          {t("bc_repeat_once")}
                        </button>
                        <button type="button" role="radio" aria-checked={daily} tabIndex={radioTab(daily)} onClick={() => setRepeat("daily")}>
                          {t("bc_repeat_daily")}
                        </button>
                      </div>
                    </div>

                    {!daily ? (
                      <div className="lb-cmp-once">
                        <label className="lb-cmp-field">
                          <span className="lb-cmp-label">{t("bc_send_date")}</span>
                          <DatePicker id="bc-date" value={date} onChange={setDate} format="D MMM YYYY" placeholder={t("select_date")} disabledDate={(d) => d.isBefore(dayjs(), "day")} />
                        </label>
                        <label className="lb-cmp-field">
                          <span className="lb-cmp-label">{t("bc_send_time")}</span>
                          <TimeField id="bc-time" value={time ? time.format("HH:mm") : null} onChange={(v) => setTime(dayjs(v, "HH:mm"))} label={c("tf_send")} />
                        </label>
                      </div>
                    ) : (
                      <>
                        <div className="lb-cmp-daily">
                          <label className="lb-cmp-field">
                            <span className="lb-cmp-label">{t("bc_daily_time")}</span>
                            <TimeField id="bc-time" value={time ? time.format("HH:mm") : null} onChange={(v) => setTime(dayjs(v, "HH:mm"))} label={c("tf_send")} />
                          </label>
                          <label className="lb-cmp-field">
                            <span className="lb-cmp-label">{t("bc_start_date")}</span>
                            <DatePicker id="bc-date" value={date} onChange={setDate} format="D MMM YYYY" placeholder={t("select_date")} disabledDate={(d) => d.isBefore(dayjs(), "day")} />
                          </label>
                          <label className="lb-cmp-field">
                            <span className="lb-cmp-label">{t("cmp_stop")}</span>
                            <DatePicker
                              id="bc-until"
                              value={until}
                              onChange={setUntil}
                              allowClear
                              format="D MMM YYYY"
                              placeholder={t("cmp_stop_none")}
                              disabledDate={(d) => d.isBefore(date ? dayjs(date) : dayjs(), "day")}
                            />
                          </label>
                        </div>
                        {nextRuns.length > 0 && (
                          <div className="lb-bc-runs">
                            <span>{t("bc_next_runs")}</span>
                            {nextRuns.map((at) => (
                              <span key={at.valueOf()} className="lb-bc-run num">
                                {at.locale(lang).format("dd D MMM HH:mm")}
                              </span>
                            ))}
                            {!until && <span className="lb-cmp-dim">{t("bc_and_on")}</span>}
                          </div>
                        )}
                        <p className="lb-bc-note">{t("bc_daily_quota_note")}</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </section>

            {quotaFailed && !editId && (
              <p className="lb-cmp-help" role="status">
                {c("bc_quota_fail")}{" "}
                <button type="button" className="lb-cmp-linkbtn" onClick={loadQuota}>
                  {c("bc_quota_retry")}
                </button>
              </p>
            )}
            <div className="lb-cmp-panel lb-cmp-bar">
              <div className="lb-cmp-bar-sum">
                {barProblem ? (
                  <span className="lb-cmp-full">{barProblem}</span>
                ) : (
                  <>
                    {t("cmp_bar_send")} <b>{sumType}</b> {t("cmp_bar_to")} <b>{account}</b> · <b>{sumWhen}</b>
                  </>
                )}
              </div>
              <div className="lb-cmp-row">
                <Button onClick={() => navigate(home)}>{t("cancel")}</Button>
                <Button type="primary" onClick={review} disabled={blocked}>
                  {t(editId ? "cmp_review_edit" : "cmp_review")}
                </Button>
              </div>
            </div>
          </div>

          <PhonePreview
            t={t}
            view={view}
            onView={setView}
            owner={owner}
            account={account}
            alt={name}
            type={type}
            data={data}
            keyword={keyword}
            clock={sendAt.format("HH:mm")}
            dayStamp={later && date ? sendAt.locale(lang).format("dd D MMM") : t("bc_today")}
            note={note}
          />
        </div>

        <Modal open={confirm} onCancel={() => setConfirm(false)} footer={null} width={540} className="lb-cmp-confirm" destroyOnClose>
          <h2>{editId ? t("cmp_cf_edit") : daily ? t("cmp_cf_daily") : later ? t("cmp_cf_later") : t("cmp_cf_now")}</h2>
          <p className="lb-cmp-help">
            {editId ? (later ? t("cmp_cf_edit_note") : t("cmp_cf_edit_now")) : daily ? t("cmp_cf_daily_note") : t("cmp_cf_note")}
          </p>
          <dl>
            <dt>{t("notify_message")}</dt>
            <dd>{name}</dd>
            <dt>{t("cmp_message")}</dt>
            <dd>{sumType}</dd>
            <dt>{t("cmp_cf_from")}</dt>
            <dd>
              <b>{account}</b> {t("cmp_cf_to_all")}
            </dd>
            <dt>{t("cmp_when")}</dt>
            <dd>
              <b>{sumWhen}</b>
            </dd>
          </dl>
          <div className="lb-cmp-quota">
            {quotaRows.map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                {value && <b className="num">{value}</b>}
              </div>
            ))}
          </div>
          <div className="lb-cmp-cf-actions">
            <Button onClick={() => setConfirm(false)}>{t("cmp_cf_back")}</Button>
            <Button type="primary" loading={sending} onClick={send}>
              {editId ? t("cmp_cf_go_edit") : daily ? t("cmp_cf_go_daily") : later ? t("cmp_cf_go_later") : t("cmp_cf_go_now")}
            </Button>
          </div>
        </Modal>
      </div>
    </ConfigProvider>
  );
}
