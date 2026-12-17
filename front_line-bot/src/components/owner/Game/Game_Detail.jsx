import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, Switch } from "antd";
import { LeftOutlined, LockOutlined, MobileOutlined, RetweetOutlined, RightOutlined } from "@ant-design/icons";
import Swal from "sweetalert2";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import { readOnly } from "../../../ui/PageToolbar";
import { PageSkeleton } from "../../../ui/Skeleton";
import { hm } from "../../../ui/time";
import { useOwnerStatus } from "../panel/useOwnerStatus";
import { CARDS, moveTo, nameOf, NUMS, rangeBody, rangeOf, rangeProblem, sampleCards, setAt, spans, toGame, toSet, usable, useNow } from "./gameLib";
import { ChatCards, ChatHint, ChatPhone, Hours, RangeFields, Stretch } from "./parts";
import GamesDrawer from "./GamesDrawer";
import SetDrawer from "./SetDrawer";
import SetList from "./SetList";

// /login/game_setting/:providerSettingId: what the bot sends for one provider at each time of day.
// The day bar and the phone answer "what will friends get"; below are the two things that decide it:
// the usual draw (games and number ranges) and the customer's own time sets.

const THUMBS = 8;
const pct = (m) => `${(m / 1440) * 100}%`;
const asText = (range) => Object.fromEntries(Object.entries(range).map(([k, v]) => [k, v.map(String)]));
const ask = (options) =>
  Swal.fire({ icon: "warning", showCancelButton: true, cancelButtonColor: "#5b6b81", ...options }).then((r) => r.isConfirmed);

export default function Game_Detail() {
  const { c } = useCopy();
  const navigate = useNavigate();
  const id = Number(useParams().providerSettingId);
  const now = useNow();
  const { status, reload } = useOwnerStatus();
  const withSets = !!status?.features?.gameTime;
  const limit = withSets ? Number(status.usage?.find((u) => u.key === "gameTime")?.limit) || 0 : 0;
  const locked = readOnly();

  const [list, setList] = useState(null);
  const [owner, setOwner] = useState(null);
  const [data, setData] = useState(null); // { id, games, chosen: [game id], sets } of the provider on screen
  const [failed, setFailed] = useState(false);
  const [at, setAtTime] = useState(null); // the time looked at; null = now
  const [seed, setSeed] = useState(1);
  const [draft, setDraft] = useState(null); // the ranges being edited, as typed
  const [savingId, setSavingId] = useState(null); // the provider whose ranges are being saved
  const [phone, setPhone] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [editing, setEditing] = useState(null); // the time set in the drawer; {} = a new one

  // The screen stays mounted while the provider changes: an answer that arrives late belongs to the
  // provider it was asked for, and must not touch the one on screen now.
  const onScreen = useRef(id);
  onScreen.current = id;
  const asked = useRef(0);
  const saving = savingId === id;

  const p = list?.find((x) => x.id === id);

  const loadList = useCallback(async () => {
    try {
      const [rows, shop] = await Promise.all([
        apiauth.get("api/game_provider/allProviderOnOwner/me"),
        apiauth.get("api/game_provider/previewOwner"),
      ]);
      setOwner(shop.data);
      setList(rows.data);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    loadList();
  }, [loadList]);

  const providerId = p?.providerId;
  const load = useCallback(async () => {
    if (!providerId || onScreen.current !== id) return;
    asked.current += 1;
    const turn = asked.current;
    const late = () => turn !== asked.current || onScreen.current !== id;
    setFailed(false);
    try {
      const [games, chosen, sets] = await Promise.all([
        apiauth.get(`api/game/allGameOwner/${providerId}`),
        withSets ? apiauth.get(`api/game_provider/getOwnerGameSetting/${id}`) : { data: [] },
        withSets ? apiauth.get(`api/owner_game_time/getAllGameTime/${id}`) : { data: [] },
      ]);
      if (late()) return;
      setData({ id, games: games.data.map(toGame), chosen: chosen.data.map((x) => x.gameId), sets: sets.data.map(toSet) });
    } catch {
      if (!late()) setFailed(true);
    }
  }, [id, providerId, withSets]);
  useEffect(() => {
    load();
  }, [load]);

  // Another provider: start from now, with nothing half edited.
  useEffect(() => {
    setAtTime(null);
    setDraft(null);
    setChoosing(false);
    setEditing(null);
    window.scrollTo(0, 0);
  }, [id]);

  const dirty = !!p && !!draft && JSON.stringify(draft) !== JSON.stringify(asText(rangeOf(p)));
  useEffect(() => {
    if (!dirty) return undefined;
    const onLeave = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const here = data?.id === id ? data : null;
  const sets = useMemo(() => here?.sets || [], [here]);
  const used = useMemo(() => usable(sets, limit), [sets, limit]);
  const pool = useMemo(() => {
    if (!here) return [];
    if (!here.chosen.length) return here.games;
    const by = new Map(here.games.map((g) => [g.id, g]));
    return here.chosen.map((g) => by.get(g)).filter(Boolean);
  }, [here]);

  const errors = Object.fromEntries(NUMS.map(({ key, max }) => [key, draft ? rangeProblem(draft[key], max) : null]));
  const wrong = Object.values(errors).some(Boolean);
  const t = at ?? now;
  const set = setAt(used, t);
  const playing = set?.games.length ? set : null; // a set left without games falls back to the draw, as on the server
  // The phone follows the ranges while they are typed, as long as they make sense.
  const rangeKey = p ? JSON.stringify(draft && !wrong ? draft : rangeOf(p)) : "";
  const logo = p?.game_provider?.img_provider;
  const cards = useMemo(
    () => (rangeKey ? sampleCards({ set: playing, pool, range: JSON.parse(rangeKey), seed, logo }) : []),
    [playing, pool, rangeKey, seed, logo]
  );

  if (failed && !here) {
    const retry = () => {
      setFailed(false);
      if (list) load();
      else loadList();
    };
    return (
      <div className="lb-panel lb-empty">
        <p>{c("gp_load_fail")}</p>
        <Button onClick={retry}>{c("retry")}</Button>
      </div>
    );
  }
  if (list && !p) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("gp_missing")}</p>
        <Link to="/login/game_setting">{c("gp_all")}</Link>
      </div>
    );
  }
  if (!list || !here) return <PageSkeleton />;

  const name = nameOf(p);
  const index = list.indexOf(p);
  const open = p.status === 0;
  const patchRow = (patch) => setList((rows) => rows.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const patchData = (patch) => setData((d) => (d?.id === id ? { ...d, ...(typeof patch === "function" ? patch(d) : patch) } : d));
  const oops = () => OpenNotification({ message: c("gp_fail"), type: 4 });
  const done = (key) => OpenNotification({ message: c(key), type: 1 });

  // Moving away inside the panel with ranges typed but not saved: ask first.
  const go = async (to) => {
    if (dirty && !(await ask({ title: c("gp_leave_t"), text: c("gp_leave_p"), confirmButtonColor: "#0e1a2b", confirmButtonText: c("gp_leave_ok"), cancelButtonText: c("gp_leave_no") }))) return;
    navigate(to);
  };
  const beside = (step) => () => go(`/login/game_setting/${list[index + step].id}`);

  const setOpen = async (on) => {
    patchRow({ status: on ? 0 : 1 });
    try {
      await apiauth.put(`api/game_provider/updateStatusOwnerProvider/${id}`, { status: on ? 0 : 1 });
    } catch {
      patchRow({ status: on ? 1 : 0 });
      oops();
    }
  };
  const saveRange = async () => {
    const body = rangeBody(draft);
    setSavingId(id);
    try {
      await apiauth.put(`api/game_provider/updateNumberProviderByOwner/${id}`, body);
      patchRow(body);
      if (onScreen.current === id) setDraft(null);
      done("gp_did_range");
    } catch {
      oops();
    }
    setSavingId((v) => (v === id ? null : v));
  };
  const saveGames = async (ids) => {
    try {
      await apiauth.post(`api/game_provider/crateOwnerGameSetting/${id}`, { selectedProviderIds: ids.map((gameId, i) => ({ gameId, order: i + 1 })) });
      patchData({ chosen: ids });
      if (onScreen.current === id) setChoosing(false);
      done("gp_did_games");
    } catch {
      oops();
    }
  };

  const moveSet = async (from, to) => {
    const next = moveTo(sets, from, to);
    patchData({ sets: next });
    try {
      await apiauth.put("api/owner_game_time/UpdateOrderOwnerGameTime", next.map((s, i) => ({ id: s.id, order: i + 1 })));
    } catch {
      patchData({ sets });
      oops();
    }
  };
  const switchSet = async (s, on) => {
    const apply = (v) => patchData((d) => ({ sets: d.sets.map((x) => (x.id === s.id ? { ...x, on: v } : x)) }));
    apply(on);
    try {
      await apiauth.put(`api/owner_game_time/UpdateStatusOwnerGameTime/${s.id}`, { status: on ? 0 : 1 });
    } catch {
      apply(!on);
      oops();
    }
  };
  const removeSet = async (s) => {
    if (!(await ask({ title: c("gp_del_t"), text: c("gp_del_p", { name: s.name }), confirmButtonColor: "#e5484d", confirmButtonText: c("gp_del_ok"), cancelButtonText: c("gp_cancel") }))) return;
    try {
      await apiauth.delete(`api/owner_game_time/deleteGameTime/${s.id}`);
      patchData((d) => ({ sets: d.sets.filter((x) => x.id !== s.id) }));
      done("gp_did_del");
      reload();
    } catch {
      oops();
    }
  };
  const savedSet = (s) => {
    done("gp_did_set");
    reload();
    if (onScreen.current !== id) return;
    setEditing(null);
    setAtTime(s.a); // show what was just set up
    load();
  };

  const many = (playing ? playing.games : pool).length > CARDS;
  let note = c("gp_ph_rand");
  if (!open) note = "";
  else if (playing) note = c(many ? "gp_ph_many" : "gp_ph_set", { n: playing.games.length });
  const poolKey = `gp_pool_${here.chosen.length ? "own" : "all"}${pool.length > CARDS ? "" : "_few"}`;

  let says;
  if (!open) says = c("gp_say_off");
  else if (set) says = [c("gp_say_set"), " ", <b key="b">{set.name}</b>];
  else if (used.length) says = [c("gp_say_usual"), " ", <b key="b">{c("gp_say_random")}</b>];
  else says = [<b key="b">{c("gp_say_random")}</b>, " ", c("gp_say_day")];

  return (
    <>
      <button type="button" className="lb-gp-back" onClick={() => go("/login/game_setting")}>
        <LeftOutlined /> {c("gp_all")}
      </button>
      <div className="lb-gp-who">
        <img src={imgUrl(logo)} onError={onImgError} alt="" />
        <div>
          <h2>{name}</h2>
          <p>{c("gp_place", { n: index + 1 })}</p>
        </div>
        <div className="lb-gp-acts">
          <label className="lb-gp-onoff">
            <Switch checked={open} disabled={locked} aria-label={c("gp_on_one", { name: name })} onChange={setOpen} />
            {c(open ? "gp_is_on" : "gp_is_off")}
          </label>
          <Button className="lb-gp-see" icon={<MobileOutlined />} onClick={() => setPhone(true)}>
            {c("gp_in_chat")}
          </Button>
          <Button icon={<LeftOutlined />} disabled={!index} aria-label={c("gp_prev")} title={c("gp_prev")} onClick={beside(-1)} />
          <Button icon={<RightOutlined />} disabled={index === list.length - 1} aria-label={c("gp_next")} title={c("gp_next")} onClick={beside(1)} />
        </div>
      </div>

      <div className="lb-gp">
        <div className="lb-gp-left">
          {/* What goes out, over the day */}
          <section className="lb-panel lb-gp-day">
            <div className="lb-gp-day-top">
              <div>
                <h3>{c("gp_sends", { name })}</h3>
                <div className="lb-gp-say" aria-live="polite">
                  <span className="num">{hm(t)}</span>
                  {at === null && <span className="lb-tag lb-tag--live lb-gp-live">{c("gp_now")}</span>}
                  <span>{says}</span>
                </div>
              </div>
              {at === null ? (
                <span className="lb-gp-tip">{c("gp_scrub")}</span>
              ) : (
                <Button size="small" onClick={() => setAtTime(null)}>
                  {c("gp_to_now")}
                </Button>
              )}
            </div>
            <div className="lb-gp-rule">
              <div className="lb-gp-bar">
                {spans(used).map((x) => (
                  <Stretch key={x.a} a={x.a} b={x.b} kind={x.set ? "is-set" : ""}>
                    {x.set ? x.set.name : c("gp_rand")}
                  </Stretch>
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={1439}
                step={5}
                value={t}
                aria-label={c("gp_scrub_label")}
                aria-valuetext={hm(t)}
                onChange={(e) => setAtTime(Number(e.target.value))}
              />
              {at !== null && <span className="lb-gp-pin" style={{ left: pct(at) }} />}
              <span className="lb-gp-nowline" style={{ left: pct(now) }} />
            </div>
            <Hours />
          </section>

          {/* The usual draw */}
          <section className="lb-panel">
            <div className="lb-gp-head">
              <div>
                <h3>{c(used.length ? "gp_usual_h" : "gp_usual_h_only")}</h3>
                <p>{c(used.length ? "gp_usual_p" : "gp_usual_p_only")}</p>
              </div>
            </div>
            <div className="lb-gp-part">
              <div className="lb-gp-line">
                <span>{pool.length ? c(poolKey, { name, n: pool.length }) : c("gp_pool_none")}</span>
                {withSets && here.games.length > 0 && (
                  <Button size="small" disabled={locked} onClick={() => setChoosing(true)}>
                    {c("gp_pool_btn")}
                  </Button>
                )}
              </div>
              <div className="lb-gp-thumbs">
                {pool.slice(0, pool.length > THUMBS ? THUMBS - 1 : THUMBS).map((g) => (
                  <img key={g.id} src={imgUrl(g.img)} onError={onImgError} alt={g.name} title={g.name} />
                ))}
                {pool.length > THUMBS && <span className="num">+{pool.length - THUMBS + 1}</span>}
              </div>
            </div>
            <div className="lb-gp-part">
              <div className="lb-gp-line">
                <span>{c("gp_between")}</span>
              </div>
              <RangeFields value={draft || asText(rangeOf(p))} errors={dirty ? errors : {}} disabled={locked || saving} onChange={setDraft} />
              {dirty && (
                <div className="lb-gp-save" role="status">
                  <span>{c("gp_unsaved")}</span>
                  <Button size="small" disabled={saving} onClick={() => setDraft(null)}>
                    {c("gp_undo")}
                  </Button>
                  <Button size="small" type="primary" disabled={wrong} loading={saving} onClick={saveRange}>
                    {c("gp_save")}
                  </Button>
                </div>
              )}
            </div>
          </section>

          {/* The customer's own hours */}
          {withSets ? (
            <SetList
              sets={sets}
              used={used}
              live={open ? setAt(used, now) : null}
              limit={limit}
              locked={locked}
              canAdd={here.games.length > 0}
              onAdd={() => setEditing({})}
              onEdit={setEditing}
              onMove={moveSet}
              onSwitch={switchSet}
              onRemove={removeSet}
            />
          ) : (
            <section className="lb-panel lb-gp-lock">
              <LockOutlined aria-hidden="true" />
              <div>
                <b>{c("gp_lock_h", { plan: status?.plan_name || "" })}</b>
                <span>{c("gp_lock_p")}</span>
              </div>
              <Button onClick={() => go("/login/plan")}>{c("gp_lock_btn")}</Button>
            </section>
          )}
        </div>

        <ChatPhone
          owner={owner}
          title={
            <>
              {c("gp_sample")} <span className="num">{hm(t)}</span>
            </>
          }
          said={name}
          note={note}
          open={phone}
          onClose={() => setPhone(false)}
          action={
            open && cards.length > 0 && (!playing || many) ? (
              <Button size="small" icon={<RetweetOutlined />} onClick={() => setSeed((n) => n + 1)}>
                {c("gp_again")}
              </Button>
            ) : null
          }
        >
          {open ? <ChatCards owner={owner} cards={cards} turn={`${id}/${playing?.id ?? "draw"}/${seed}/${phone}`} /> : <ChatHint>{c("gp_ph_off")}</ChatHint>}
        </ChatPhone>
      </div>

      {withSets && (
        <>
          <GamesDrawer open={choosing} name={name} games={here.games} chosen={here.chosen} onClose={() => setChoosing(false)} onSave={saveGames} />
          <SetDrawer
            set={editing}
            providerSettingId={id}
            games={here.games}
            others={used.filter((s) => s.id !== editing?.id)}
            range={rangeOf(p)}
            onClose={() => setEditing(null)}
            onSaved={savedSet}
          />
        </>
      )}
    </>
  );
}
