import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Drawer, Dropdown, Input } from "antd";
import { CheckOutlined, CloseOutlined, DownOutlined, SearchOutlined } from "@ant-design/icons";
import Swal from "sweetalert2";
import apiauth from "../../../config/owner/apiauth";
import config from "../../../config/configapi";
import OpenNotification from "../../../Toast/OpenNotification";
import { readOnly } from "../../../ui/PageToolbar";
import imageEmpty from "../../../image/emptyimg.png";

// A customer's own game set ("ชุดของฉัน"): games from any providers, and how the numbers on their cards are made.
// Server: /api/broadcast/gameCatalog, /api/broadcast/gameSets (game_set.controller.js).

export const MAX_GAMES = 20;
export const CARDS_PER_SEND = 5;
const CHIP_PROVIDERS = 5;
export const fmt = (n) => Number(n ?? 0).toLocaleString("en-US");
export const imgUrl = (path) => (path ? `${config.API_SERVER}${path}` : imageEmpty);
export const onImgError = ({ currentTarget }) => {
  currentTarget.onerror = null;
  currentTarget.src = imageEmpty;
};

let catalogCache = null;
export const loadCatalog = async () => {
  if (!catalogCache) {
    const res = await apiauth.get("api/broadcast/gameCatalog");
    catalogCache = res.data;
  }
  return catalogCache;
};

const mid = (range, step = 1) => Math.round((range[0] + range[1]) / 2 / step) * step;
const digits = (v) => String(v ?? "").replace(/[^0-9]/g, "");
const toNum = (v, fallback) => (v === "" || v === undefined || v === null ? fallback : Number(v));

const fromSet = (set) => ({
  name: set?.name ?? "",
  value_mode: set?.value_mode ?? "random",
  range_source: set?.range_source ?? "provider",
  win: [set?.win_min ?? 70, set?.win_max ?? 95],
  spin: [set?.spin_min ?? 60, set?.spin_max ?? 90],
  mul: [set?.mul_min ?? 9000, set?.mul_max ?? 20000],
  ids: (set?.items ?? []).map((it) => it.gameId),
  values: Object.fromEntries((set?.items ?? []).map((it) => [it.gameId, { winrate: it.winrate, spin: it.spin, multiply: it.multiply }])),
});

// One field: low – high, then the unit.
function RangeField({ label, unit, value, onChange }) {
  const show = (v) => (unit === "x" ? (v === "" ? "" : fmt(v)) : v);
  return (
    <div>
      <span className="lb-cmp-label">{label}</span>
      <span className="lb-gs-pair">
        <input className="num" inputMode="numeric" aria-label={`${label} min`} value={show(value[0])} onChange={(e) => onChange([digits(e.target.value), value[1]])} />
        <span aria-hidden>–</span>
        <input className="num" inputMode="numeric" aria-label={`${label} max`} value={show(value[1])} onChange={(e) => onChange([value[0], digits(e.target.value)])} />
        <span className="lb-gs-cap num">{unit}</span>
      </span>
    </div>
  );
}

function CellInput({ label, unit, value, onChange, before }) {
  return (
    <span className="lb-gs-pair is-cell">
      {before && <span className="lb-gs-cap is-before num">{unit}</span>}
      <input
        className="num"
        inputMode="numeric"
        aria-label={label}
        value={unit === "x" ? (value === "" ? "" : fmt(value)) : value}
        onChange={(e) => onChange(digits(e.target.value))}
      />
      {!before && <span className="lb-gs-cap num">{unit}</span>}
    </span>
  );
}

const ICON_RANDOM = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 7h3.5c3 0 4.5 10 8 10H21M3 17h3.5c1.4 0 2.4-2 3.3-4.4M14.2 10.4c.9-1.9 1.8-3.4 3.3-3.4H21M18 4l3 3-3 3M18 14l3 3-3 3" />
  </svg>
);
const ICON_FIXED = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 6h10M4 12h16M4 18h7" />
    <circle cx="17" cy="6" r="2" />
    <circle cx="14" cy="18" r="2" />
  </svg>
);

export default function GameSetDrawer({ t, open, set, onClose, onSaved, onDeleted }) {
  const [catalog, setCatalog] = useState(null);
  const [form, setForm] = useState(fromSet(null));
  const [tab, setTab] = useState("games");
  const [search, setSearch] = useState("");
  const [providerId, setProviderId] = useState(null);
  const [saving, setSaving] = useState(false);
  const locked = readOnly();

  useEffect(() => {
    if (!open) return;
    setForm(fromSet(set));
    setTab("games");
    setSearch("");
    setProviderId(null);
    loadCatalog()
      .then(setCatalog)
      .catch(() => OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, set?.id]);

  const providers = useMemo(() => catalog?.providers ?? [], [catalog]);
  const gameIndex = useMemo(() => {
    const map = new Map();
    for (const p of providers) for (const g of p.games) map.set(g.id, { ...g, provider: p });
    return map;
  }, [providers]);

  const patch = (p) => setForm((f) => ({ ...f, ...p }));

  const toggleGame = (id) => {
    setForm((f) => {
      if (f.ids.includes(id)) return { ...f, ids: f.ids.filter((x) => x !== id) };
      if (f.ids.length >= MAX_GAMES) {
        OpenNotification({ message: t("gs_limit_reached", { max: MAX_GAMES }), type: 3 });
        return f;
      }
      const g = gameIndex.get(id);
      const values = f.values[id]
        ? f.values
        : {
            ...f.values,
            [id]: g
              ? { winrate: mid(g.provider.range.win), spin: mid(g.provider.range.spin), multiply: mid(g.provider.range.mul, 1000) }
              : { winrate: 80, spin: 70, multiply: 10000 },
          };
      return { ...f, ids: [...f.ids, id], values };
    });
  };

  const setValue = (id, key, v) => setForm((f) => ({ ...f, values: { ...f.values, [id]: { ...f.values[id], [key]: v } } }));

  // Provider chips: all, the first few providers, the chosen one when it is further down, and the rest in a menu.
  const chipIds = providers.slice(0, CHIP_PROVIDERS).map((p) => p.id);
  if (providerId && !chipIds.includes(providerId)) chipIds.push(providerId);
  const chipProviders = chipIds.map((id) => providers.find((p) => p.id === id)).filter(Boolean);
  const moreProviders = providers.filter((p) => !chipIds.includes(p.id));

  const query = search.trim().toLowerCase();
  const shown = providers
    .filter((p) => !providerId || p.id === providerId)
    .flatMap((p) => p.games.map((g) => ({ ...g, provider: p })))
    .filter((g) => !query || g.name.toLowerCase().includes(query));

  const chosen = form.ids.map((id) => gameIndex.get(id)).filter(Boolean);
  const providerN = new Set(chosen.map((g) => g.provider.id)).size;
  const fixed = form.value_mode === "fixed";
  const setRange = !fixed && form.range_source === "set";

  const save = async () => {
    const name = form.name.trim();
    if (!name) {
      setTab("games");
      return OpenNotification({ message: `${t("gs_need_name")}`, type: 3 });
    }
    if (!form.ids.length) {
      setTab("games");
      return OpenNotification({ message: `${t("gs_need_game")}`, type: 3 });
    }
    const pair = (p, lo, hi) => [toNum(p[0], lo), toNum(p[1], hi)];
    const win = pair(form.win, 0, 100);
    const spin = pair(form.spin, 0, 100);
    const mul = pair(form.mul, 1, 1000000);
    if (win[0] > win[1] || spin[0] > spin[1] || mul[0] > mul[1] || win[1] > 100 || spin[1] > 100 || mul[0] < 1 || mul[1] > 1000000) {
      setTab("values");
      return OpenNotification({ message: `${t("gs_bad_range")}`, type: 3 });
    }
    const items = form.ids.map((gameId) => {
      const v = form.values[gameId] ?? {};
      return { gameId, winrate: toNum(v.winrate, 80), spin: toNum(v.spin, 70), multiply: toNum(v.multiply, 10000) };
    });
    if (fixed && items.some((it) => it.winrate > 100 || it.spin > 100 || it.multiply < 1 || it.multiply > 1000000)) {
      setTab("values");
      return OpenNotification({ message: `${t("gs_bad_value")}`, type: 3 });
    }
    const body = {
      name,
      value_mode: form.value_mode,
      range_source: form.range_source,
      win_min: win[0],
      win_max: win[1],
      spin_min: spin[0],
      spin_max: spin[1],
      mul_min: mul[0],
      mul_max: mul[1],
      items,
    };
    setSaving(true);
    try {
      const res = set?.id ? await apiauth.put(`api/broadcast/gameSets/${set.id}`, body) : await apiauth.post("api/broadcast/gameSets", body);
      OpenNotification({ message: `${t("gs_saved")}`, type: 1 });
      onSaved(res.data);
    } catch (err) {
      const code = err?.response?.status;
      OpenNotification({ message: code === 405 ? `${t("gs_set_limit")}` : `${t("an_error_occurred")}`, type: 4 });
    }
    setSaving(false);
  };

  const remove = () => {
    Swal.fire({
      title: `${t("confirm_deletion")}`,
      text: t("gs_delete_text", { name: set?.name ?? "", interpolation: { escapeValue: false } }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e5484d",
      cancelButtonColor: "#5b6b81",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      try {
        await apiauth.delete(`api/broadcast/gameSets/${set.id}`);
        OpenNotification({ message: `${t("gs_deleted")}`, type: 1 });
        onDeleted(set.id);
      } catch (err) {
        const inUse = err?.response?.status === 409;
        OpenNotification({ message: inUse ? `${t("gs_in_use")}` : `${t("an_error_occurred")}`, type: inUse ? 3 : 4 });
      }
    });
  };

  const chip = (key, label, count, logo, on, onClick) => (
    <button key={key} type="button" className={`lb-gs-chip${on ? " is-on" : ""}${logo ? " has-logo" : ""}`} aria-pressed={on} onClick={onClick}>
      {logo && <img src={imgUrl(logo)} onError={onImgError} alt="" />}
      {label}
      <span className="num">{count}</span>
    </button>
  );

  const gamesPane = (
    <>
      <div className="lb-gs-fixed">
        <div className="lb-gs-two">
          <label className="lb-cmp-field">
            <span className="lb-cmp-label">{t("gs_name")}</span>
            <Input value={form.name} maxLength={30} placeholder={t("gs_name_ph")} onChange={(e) => patch({ name: e.target.value })} />
          </label>
          <label className="lb-cmp-field">
            <span className="lb-cmp-label">{t("gs_search_game")}</span>
            <Input
              allowClear
              value={search}
              placeholder={t("gs_search_ph")}
              suffix={<SearchOutlined style={{ color: "var(--ink-400)" }} />}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        <div role="group" aria-label={t("gs_filter_provider")} className="lb-gs-chips">
          {chip("all", t("gs_all_providers"), gameIndex.size, null, !providerId, () => setProviderId(null))}
          {chipProviders.map((p) => chip(p.id, p.name.toUpperCase(), p.games.length, p.img, providerId === p.id, () => setProviderId(p.id)))}
          {moreProviders.length > 0 && (
            <Dropdown
              trigger={["click"]}
              menu={{
                items: moreProviders.map((p) => ({ key: String(p.id), label: `${p.name.toUpperCase()} · ${p.games.length}` })),
                onClick: ({ key }) => setProviderId(Number(key)),
                style: { maxHeight: 320, overflowY: "auto" },
              }}
            >
              <button type="button" className="lb-gs-chip is-more">
                {t("gs_more_providers", { n: moreProviders.length })}
                <DownOutlined style={{ fontSize: 10 }} />
              </button>
            </Dropdown>
          )}
        </div>
      </div>
      <div className="lb-gs-scroll">
        {!catalog ? (
          <div className="lb-cmp-empty">{t("loading")}</div>
        ) : shown.length === 0 ? (
          <div className="lb-cmp-empty">{t("gs_no_games_found")}</div>
        ) : (
          <div className="lb-gs-grid">
            {shown.map((g) => {
              const on = form.ids.includes(g.id);
              return (
                <button key={g.id} type="button" role="checkbox" aria-checked={on} className={`lb-gs-game${on ? " is-on" : ""}`} onClick={() => toggleGame(g.id)}>
                  <img className="lb-gs-game-img" src={imgUrl(g.img)} onError={onImgError} alt="" loading="lazy" />
                  <span className="lb-gs-box" aria-hidden>
                    <CheckOutlined />
                  </span>
                  <span className="lb-gs-game-foot">
                    <img src={imgUrl(g.provider.img)} onError={onImgError} alt="" />
                    <span>
                      <span className="lb-gs-game-name">{g.name}</span>
                      <span className="lb-gs-game-prov">{g.provider.name}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );

  const rangeText = (g, key) => {
    const r = setRange ? { win: form.win, spin: form.spin, mul: form.mul }[key] : g.provider.range[key];
    return key === "mul" ? `x${fmt(r[0])}–${fmt(r[1])}` : `${r[0]}–${r[1]}%`;
  };

  const valuesPane = (
    <div className="lb-gs-scroll lb-gs-values">
      <div role="radiogroup" aria-label={t("gs_tab_values")} className="lb-gs-modes">
        <button type="button" role="radio" aria-checked={!fixed} className={`lb-cmp-tile${!fixed ? " is-on" : ""}`} onClick={() => patch({ value_mode: "random" })}>
          <span className="lb-cmp-tile-title">
            {ICON_RANDOM}
            {t("gs_random")}
            <span className="lb-gs-badge">{t("gs_recommended")}</span>
          </span>
          <span className="lb-cmp-tile-desc">{t("gs_random_desc")}</span>
        </button>
        <button type="button" role="radio" aria-checked={fixed} className={`lb-cmp-tile${fixed ? " is-on" : ""}`} onClick={() => patch({ value_mode: "fixed" })}>
          <span className="lb-cmp-tile-title">
            {ICON_FIXED}
            {t("gs_fixed")}
          </span>
          <span className="lb-cmp-tile-desc">{t("gs_fixed_desc")}</span>
        </button>
      </div>

      {!fixed && (
        <div className="lb-cmp-stack" style={{ gap: 10 }}>
          <div>
            <span className="lb-cmp-label" id="gs-range-l">
              {t("gs_range_label")}
            </span>
            <div role="radiogroup" aria-labelledby="gs-range-l" className="lb-cmp-seg">
              {[
                ["provider", t("gs_range_provider")],
                ["set", t("gs_range_set")],
              ].map(([key, label]) => (
                <button key={key} type="button" role="radio" aria-checked={form.range_source === key} onClick={() => patch({ range_source: key })}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {setRange ? (
            <div className="lb-gs-ranges">
              <RangeField label={t("gs_win")} unit="%" value={form.win} onChange={(v) => patch({ win: v })} />
              <RangeField label={t("spin_txt")} unit="%" value={form.spin} onChange={(v) => patch({ spin: v })} />
              <RangeField label={t("multiply_txt")} unit="x" value={form.mul} onChange={(v) => patch({ mul: v })} />
            </div>
          ) : (
            <p className="lb-cmp-help">
              {t("gs_range_provider_note_a")} <Link to="/login/game_setting">{t("gs_range_provider_link")}</Link> {t("gs_range_provider_note_b")}
            </p>
          )}
        </div>
      )}

      {chosen.length === 0 ? (
        <div className="lb-cmp-emptybox">
          <span>{t("gs_need_game")}</span>
        </div>
      ) : (
        <div className="lb-gs-table" role="table" aria-label={t("gs_tab_values")}>
          <div className="lb-gs-vrow is-head" role="row">
            <span role="columnheader">{t("game")}</span>
            <span role="columnheader">{t("gs_win")}</span>
            <span role="columnheader">{t("spin_txt")}</span>
            <span role="columnheader">{t("multiply_txt")}</span>
          </div>
          {chosen.map((g) => {
            const v = form.values[g.id] ?? {};
            return (
              <div key={g.id} className="lb-gs-vrow" role="row">
                <span className="lb-gs-vgame" role="cell">
                  <img src={imgUrl(g.img)} onError={onImgError} alt="" />
                  <span>
                    <span className="lb-gs-game-name">{g.name}</span>
                    <span className="lb-gs-game-prov">{g.provider.name}</span>
                  </span>
                </span>
                {fixed ? (
                  <>
                    <span role="cell">
                      <CellInput label={`${t("gs_win")} ${g.name}`} unit="%" value={v.winrate ?? ""} onChange={(x) => setValue(g.id, "winrate", x)} />
                    </span>
                    <span role="cell">
                      <CellInput label={`${t("spin_txt")} ${g.name}`} unit="%" value={v.spin ?? ""} onChange={(x) => setValue(g.id, "spin", x)} />
                    </span>
                    <span role="cell">
                      <CellInput before label={`${t("multiply_txt")} ${g.name}`} unit="x" value={v.multiply ?? ""} onChange={(x) => setValue(g.id, "multiply", x)} />
                    </span>
                  </>
                ) : (
                  <>
                    <span role="cell" className="num lb-gs-vnum">{rangeText(g, "win")}</span>
                    <span role="cell" className="num lb-gs-vnum">{rangeText(g, "spin")}</span>
                    <span role="cell" className="num lb-gs-vnum">{rangeText(g, "mul")}</span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
      <p className="lb-cmp-help">{fixed ? t("gs_val_hint_fixed") : setRange ? t("gs_val_hint_set") : t("gs_val_hint_provider")}</p>
    </div>
  );

  const selHint =
    chosen.length === 0 ? t("gs_need_game") : chosen.length > CARDS_PER_SEND ? t("gs_sel_hint_random", { k: CARDS_PER_SEND }) : t("gs_sel_hint_all");

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="min(720px, 100vw)"
      destroyOnClose
      closable={false}
      className="lb-gs-drawer"
      title={
        <div className="lb-gs-top">
          <div className="lb-gs-top-row">
            <div>
              <h2>{set?.id ? t("gs_drawer_edit") : t("gs_drawer_new")}</h2>
              <p>{t("gs_drawer_sub", { k: CARDS_PER_SEND })}</p>
            </div>
            <button type="button" className="lb-gs-close" aria-label={t("gs_close")} onClick={onClose}>
              <CloseOutlined />
            </button>
          </div>
          <div role="tablist" aria-label={t("gs_steps")} className="lb-gs-tabs">
            <button type="button" role="tab" aria-selected={tab === "games"} onClick={() => setTab("games")}>
              {t("gs_tab_games")}
              <span className="lb-gs-count num">{form.ids.length}</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === "values"} onClick={() => setTab("values")}>
              {t("gs_tab_values")}
              <span className="lb-gs-tabnote">· {fixed ? t("gs_fixed_tag") : t("gs_random_tag")}</span>
            </button>
          </div>
        </div>
      }
      footer={
        <div className="lb-gs-foot">
          <div className="lb-gs-foot-sum">
            {t("gs_sel_sum", { n: chosen.length, p: providerN })}
            <span>{selHint}</span>
          </div>
          <div className="lb-gs-foot-right">
            {set?.id && (
              <Button type="text" danger onClick={remove} disabled={locked}>
                {t("gs_delete_set")}
              </Button>
            )}
            <Button onClick={onClose}>{t("cancel")}</Button>
            <Button type="primary" loading={saving} disabled={locked} onClick={save}>
              {t("gs_save_set")}
            </Button>
          </div>
        </div>
      }
    >
      {tab === "games" ? gamesPane : valuesPane}
    </Drawer>
  );
}
