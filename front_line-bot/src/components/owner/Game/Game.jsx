import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Checkbox, Drawer, Input, Switch } from "antd";
import { MobileOutlined, RightOutlined, SearchOutlined } from "@ant-design/icons";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { getLimit, hasFeature } from "../../../config/owner/subscriptionLimits";
import { useCopy } from "../../../ui/copy";
import { fmtNum } from "../../../ui/format";
import { readOnly } from "../../../ui/PageToolbar";
import { PageSkeleton } from "../../../ui/Skeleton";
import { imgUrl, onImgError } from "../Broadcast/GameSetDrawer";
import { moveTo, nameOf, NUMS, rangeBody, rangeOf, rangeProblem, setAt, spans, toSet, usable, useNow } from "./gameLib";
import { ChatHint, ChatMenu, ChatPhone, PER_PAGE, RangeFields, SortList, SortRow } from "./parts";

// /login/game_setting: the providers in the BONUSTIME menu. Order, open/close (one or many), number
// ranges for many at once; a row opens the provider's own page.

// Coming back from a provider's page returns to the same place in the list.
let kept = { q: "", f: "all", y: 0 };

const BLANK = { w: ["", ""], s: ["", ""], m: ["", ""] };

function BulkDrawer({ open, count, saving, onClose, onSave }) {
  const { c } = useCopy();
  const [draft, setDraft] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [need, setNeed] = useState(false);
  useEffect(() => {
    if (!open) return;
    setDraft(BLANK);
    setErrors({});
    setNeed(false);
  }, [open]);

  const check = (d) => Object.fromEntries(NUMS.map(({ key, max }) => [key, rangeProblem(d[key], max, true)]));
  const save = () => {
    const bad = check(draft);
    setErrors(bad);
    if (Object.values(bad).some(Boolean)) return;
    const filled = NUMS.map((n) => n.key).filter((k) => draft[k][0] !== "");
    if (!filled.length) return setNeed(true);
    return onSave(rangeBody(draft, filled));
  };
  return (
    <Drawer
      open={open}
      onClose={() => !saving && onClose()} // what is being saved stays on screen until the answer comes
      width="min(480px, 100vw)"
      destroyOnClose
      className="lb-gp-drawer"
      title={c("gp_bulk_title", { n: count })}
      footer={
        <div className="lb-gp-foot">
          {need && <p role="alert">{c("gp_bulk_need")}</p>}
          <Button disabled={saving} onClick={onClose}>{c("gp_cancel")}</Button>
          <Button type="primary" loading={saving} onClick={save}>
            {c("gp_bulk_save", { n: count })}
          </Button>
        </div>
      }
    >
      <p className="lb-gp-hint" style={{ margin: "0 0 18px" }}>
        {c("gp_bulk_hint")}
      </p>
      <RangeFields
        stacked
        disabled={saving}
        value={draft}
        errors={errors}
        placeholder={c("gp_bulk_same")}
        onChange={(d) => {
          setDraft(d);
          setNeed(false);
          // A wrong range is said as it is typed only once it has been said; a half-typed one is not wrong yet.
          setErrors((old) => (Object.values(old).some(Boolean) ? check(d) : old));
        }}
      />
    </Drawer>
  );
}

export default function Game() {
  const { c } = useCopy();
  const now = useNow();
  const locked = readOnly();
  const withSets = hasFeature("gameTime");
  const limit = getLimit("gameTime_limit");

  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const [sets, setSets] = useState({}); // provider setting id -> its time sets
  const [owner, setOwner] = useState(null);
  const [q, setQ] = useState(kept.q);
  const [f, setF] = useState(kept.f);
  const [picked, setPicked] = useState(new Set());
  const [arranging, setArranging] = useState(false); // phones: the position box shows only while reordering
  const [phone, setPhone] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [list, times, shop] = await Promise.all([
        apiauth.get("api/game_provider/allProviderOnOwner/me"),
        withSets ? apiauth.get("api/owner_game_time/getAllGameTimeByOwner/me") : { data: [] },
        apiauth.get("api/game_provider/previewOwner"),
      ]);
      const by = {};
      for (const row of times.data) (by[row.providerSettingId] ??= []).push(toSet(row));
      setSets(by);
      setOwner(shop.data);
      setRows(list.data);
    } catch {
      setFailed(true);
    }
  }, [withSets]);
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    kept = { ...kept, q, f };
  }, [q, f]);
  const ready = !!rows;
  // A layout effect: the listener must be gone before the list leaves the page, or the jump to the top counts too.
  useLayoutEffect(() => {
    if (!ready) return undefined;
    window.scrollTo(0, kept.y);
    const onScroll = () => {
      kept.y = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ready]);

  const counts = useMemo(() => {
    const all = rows || [];
    const on = all.filter((p) => p.status === 0).length;
    return { all: all.length, on, set: all.filter((p) => sets[p.id]?.length).length, off: all.length - on };
  }, [rows, sets]);

  const order = useRef(null); // the ids in the last order the server has, to return to when a save fails
  if (failed && !rows) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("gp_load_fail")}</p>
        <Button onClick={load}>{c("retry")}</Button>
      </div>
    );
  }
  if (!rows) return <PageSkeleton />;

  const oops = () => OpenNotification({ message: c("gp_fail"), type: 4 });
  const needle = q.trim().toUpperCase();
  const shown = rows.filter(
    (p) => nameOf(p).includes(needle) && (f === "all" || (f === "set" ? sets[p.id]?.length : f === "on" ? p.status === 0 : p.status !== 0))
  );
  const free = !needle && f === "all" && !locked; // positions only mean something in the whole list

  const move = async (from, to) => {
    if (from === to) return;
    const before = order.current || rows.map((p) => p.id);
    const next = moveTo(rows, from, to);
    setRows(next);
    try {
      await apiauth.put("api/game_provider/updateOrderOwnerProvider", next.map((p, i) => ({ id: p.id, order: i + 1 })));
      order.current = next.map((p) => p.id);
    } catch {
      setRows((list) => [...list].sort((a, b) => before.indexOf(a.id) - before.indexOf(b.id)));
      oops();
    }
  };
  const setStatus = async (ids, status) => {
    const before = new Map(rows.map((p) => [p.id, p.status]));
    const apply = (get) => setRows((list) => list.map((p) => (ids.includes(p.id) ? { ...p, status: get(p) } : p)));
    apply(() => status);
    try {
      if (ids.length === 1) await apiauth.put(`api/game_provider/updateStatusOwnerProvider/${ids[0]}`, { status });
      else await apiauth.put("api/game_provider/updateStatusManyOwnerProvider", { providerIds: ids, status });
      return true;
    } catch {
      apply((p) => before.get(p.id));
      oops();
      return false;
    }
  };
  const bulkStatus = async (status) => {
    const ids = [...picked];
    setSaving(true);
    if (await setStatus(ids, status)) {
      pick(ids, false);
      OpenNotification({ message: c(status ? "gp_did_off" : "gp_did_on", { n: ids.length }), type: 1 });
    }
    setSaving(false);
  };
  const bulkRanges = async (body) => {
    const ids = [...picked];
    setSaving(true);
    try {
      await apiauth.put("api/game_provider/updateNumberOwnerProvider", { providerIds: ids, ...body });
      setRows((list) => list.map((p) => (ids.includes(p.id) ? { ...p, ...body } : p)));
      pick(ids, false);
      setBulk(false);
      OpenNotification({ message: c("gp_did_bulk", { n: ids.length }), type: 1 });
    } catch {
      oops();
    }
    setSaving(false);
  };
  const pick = (ids, on) =>
    setPicked((old) => {
      const next = new Set(old);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const open = rows.filter((p) => p.status === 0);
  const pages = Math.ceil(open.length / PER_PAGE);
  const tabs = ["all", "on", ...(withSets ? ["set"] : []), "off"];
  const pickedShown = shown.filter((p) => picked.has(p.id)).length;

  return (
    <>
      <div className="lb-gp">
        <div className="lb-gp-left">
          <p className="lb-gp-lead">
            {c("gp_lead_a")} <span className="lb-gp-kbd num">BONUSTIME</span> {c("gp_lead_b")} <b>{c(withSets ? "gp_lead_c" : "gp_lead_basic")}</b>
          </p>
          <section className="lb-panel" aria-label={c("gp_providers")}>
            <div className="lb-gp-tools">
              <Input
                className="lb-gp-find"
                allowClear
                value={q}
                prefix={<SearchOutlined />}
                placeholder={c("gp_find")}
                aria-label={c("gp_find")}
                onChange={(e) => setQ(e.target.value)}
              />
              <div className="lb-cmp-seg lb-gp-seg" role="group" aria-label={c("gp_show")}>
                {tabs.map((k) => (
                  <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}>
                    {c(`gp_f_${k}`)} <span className="num">{counts[k]}</span>
                  </button>
                ))}
              </div>
              <Checkbox
                className="lb-gp-all"
                disabled={locked || !shown.length}
                checked={pickedShown > 0 && pickedShown === shown.length}
                indeterminate={pickedShown > 0 && pickedShown < shown.length}
                onChange={(e) => pick(shown.map((p) => p.id), e.target.checked)}
              >
                {c("gp_pick_all")}
              </Checkbox>
              <Button className="lb-gp-arrange" disabled={!free && !arranging} onClick={() => setArranging((v) => !v)}>
                {c(arranging ? "gp_arrange_done" : "gp_arrange")}
              </Button>
              <Button className="lb-gp-see" icon={<MobileOutlined />} onClick={() => setPhone(true)}>
                {c("gp_in_chat")}
              </Button>
            </div>

            <div data-sortlist>
              <SortList ids={shown.map((p) => p.id)} onMove={move}>
                {shown.map((p) => (
                  <SortRow key={p.id} id={p.id} disabled={!free} className={`lb-gp-row${p.status ? " is-off" : ""}${picked.has(p.id) ? " is-picked" : ""}${arranging && free ? " is-move" : ""}`}>
                    {({ handle }) => (
                      <ProviderRow
                        p={p}
                        place={rows.indexOf(p) + 1}
                        total={rows.length}
                        handle={handle}
                        free={free}
                        locked={locked}
                        picked={picked.has(p.id)}
                        when={<When p={p} sets={sets[p.id] || []} withSets={withSets} limit={limit} now={now} />}
                        onPick={(on) => pick([p.id], on)}
                        onPlace={(to) => move(rows.indexOf(p), to - 1)}
                        onStatus={(on) => setStatus([p.id], on ? 0 : 1)}
                      />
                    )}
                  </SortRow>
                ))}
              </SortList>
            </div>
            {!shown.length && <p className="lb-gp-none">{c(rows.length ? "gp_none_found" : "gp_none")}</p>}
          </section>
        </div>

        <ChatPhone
          owner={owner}
          title={c("gp_seen")}
          said="BONUSTIME"
          open={phone}
          onClose={() => setPhone(false)}
          note={open.length ? c(pages > 1 ? "gp_seen_note" : "gp_seen_one", { n: open.length, p: pages }) : ""}
        >
          {open.length ? <ChatMenu owner={owner} providers={open} picked={picked} /> : <ChatHint>{c("gp_seen_none")}</ChatHint>}
        </ChatPhone>
      </div>

      {picked.size > 0 && (
        <div className="lb-gp-bulk" role="region" aria-label={c("gp_picked", { n: picked.size })}>
          <b>{c("gp_picked", { n: picked.size })}</b>
          <button type="button" className="is-main" disabled={saving} onClick={() => setBulk(true)}>
            {c("gp_bulk_range")}
          </button>
          <button type="button" disabled={saving} onClick={() => bulkStatus(0)}>
            {c("gp_bulk_on")}
          </button>
          <button type="button" disabled={saving} onClick={() => bulkStatus(1)}>
            {c("gp_bulk_off")}
          </button>
          <button type="button" disabled={saving} onClick={() => setPicked(new Set())}>
            {c("gp_bulk_none")}
          </button>
        </div>
      )}
      <BulkDrawer open={bulk} count={picked.size} saving={saving} onClose={() => setBulk(false)} onSave={bulkRanges} />
    </>
  );
}

// What the provider sends over a day, in a few words and a strip of the 24 hours.
function When({ p, sets, withSets, limit, now }) {
  const { c } = useCopy();
  if (p.status) {
    return (
      <>
        <b>{c("gp_closed")}</b>
        {c("gp_closed_sub")}
      </>
    );
  }
  const used = withSets ? usable(sets, limit) : [];
  if (!used.length) return c("gp_random_day", { n: fmtNum((withSets && p.chosen_count) || p.game_count) });
  const live = setAt(used, now);
  return (
    <>
      <b>{live ? c("gp_set_now", { name: live.name }) : c("gp_set_n", { n: used.length })}</b>
      <span className="lb-gp-mini" aria-hidden="true">
        {spans(used)
          .filter((x) => x.set)
          .map((x) => (
            <i key={x.a} style={{ left: `${(x.a / 1440) * 100}%`, width: `${((x.b - x.a) / 1440) * 100}%` }} />
          ))}
      </span>
    </>
  );
}

function ProviderRow({ p, place, total, handle, free, locked, picked, when, onPick, onPlace, onStatus }) {
  const { c } = useCopy();
  const name = nameOf(p);
  const r = rangeOf(p);
  const [typed, setTyped] = useState(null);
  const commit = () => {
    const n = parseInt(typed, 10);
    setTyped(null);
    if (n) onPlace(Math.min(total, Math.max(1, n)));
  };
  return (
    <>
      <Link className="lb-gp-link" to={`/login/game_setting/${p.id}`} aria-label={c("gp_open_one", { name })} draggable={false} />
      <Checkbox className="lb-gp-chk" checked={picked} disabled={locked} aria-label={c("gp_pick_one", { name })} onChange={(e) => onPick(e.target.checked)} />
      <input
        {...handle}
        className="lb-gp-no num"
        inputMode="numeric"
        value={typed ?? place}
        disabled={!free}
        title={c(free || locked ? "gp_order_tip" : "gp_order_filtered")}
        aria-label={c("gp_order_of", { name })}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 3))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setTyped(null);
        }}
      />
      <img className="lb-gp-logo" src={imgUrl(p.game_provider?.img_provider)} onError={onImgError} alt="" loading="lazy" />
      <div className="lb-gp-name">
        <b>{name}</b>
        <small>{c("gp_range", { w: r.w.join("–"), m: r.m.map(fmtNum).join("–") })}</small>
      </div>
      <div className="lb-gp-when">{when}</div>
      <Switch checked={p.status === 0} disabled={locked} aria-label={c("gp_on_one", { name })} onChange={onStatus} />
      <RightOutlined className="lb-gp-go" aria-hidden="true" />
    </>
  );
}
