import React, { useEffect, useState } from "react";
import { Button, Select } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { readOnly } from "../../../ui/PageToolbar";
import { imgUrl, onImgError } from "../../../ui/picture";
import GameSetDrawer, { CARDS_PER_SEND, fmt } from "./GameSetDrawer";

// The "ชุดของฉัน" side of the game message: choose one of the customer's own sets, or make / edit one.

const providerCount = (set) => new Set((set?.items ?? []).map((it) => it.game?.providerId).filter(Boolean)).size;

const valueLine = (t, set) => {
  if (set.value_mode === "fixed") return t("gs_mode_fixed_short");
  if (set.range_source === "set") {
    return t("gs_mode_set_short", {
      win: `${set.win_min}–${set.win_max}%`,
      spin: `${set.spin_min}–${set.spin_max}%`,
      mul: `x${fmt(set.mul_min)}–${fmt(set.mul_max)}`,
      interpolation: { escapeValue: false },
    });
  }
  return t("gs_mode_provider_short");
};

export default function GameSetPicker({ t, value, onChange }) {
  const [sets, setSets] = useState(null);
  const [drawer, setDrawer] = useState({ open: false, set: null });
  const locked = readOnly();

  useEffect(() => {
    apiauth
      .get("api/broadcast/gameSets")
      .then((res) => {
        const list = res.data ?? [];
        setSets(list);
        // A cloned broadcast keeps its set: report its name and size to the composer.
        const current = list.find((s) => s.id === value);
        if (current) onChange(current.id, current);
      })
      .catch(() => {
        setSets([]);
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = sets?.find((s) => s.id === value) ?? null;
  const games = (current?.items ?? []).filter((it) => it.game);

  const onSaved = (saved) => {
    setSets((list) => [saved, ...(list ?? []).filter((s) => s.id !== saved.id)]);
    onChange(saved.id, saved);
    setDrawer({ open: false, set: null });
  };
  const onDeleted = (id) => {
    setSets((list) => (list ?? []).filter((s) => s.id !== id));
    if (value === id) onChange(null, null);
    setDrawer({ open: false, set: null });
  };

  const drawerEl = (
    <GameSetDrawer
      t={t}
      open={drawer.open}
      set={drawer.set}
      onClose={() => setDrawer({ open: false, set: null })}
      onSaved={onSaved}
      onDeleted={onDeleted}
    />
  );
  const newButton = (
    <Button icon={<PlusOutlined />} disabled={locked} onClick={() => setDrawer({ open: true, set: null })}>
      {t("gs_new_set")}
    </Button>
  );

  if (sets === null) return <div className="lb-cmp-empty">{t("loading")}</div>;

  if (sets.length === 0) {
    return (
      <div className="lb-cmp-emptybox">
        <div>
          <div className="lb-cmp-emptybox-title">{t("gs_empty_title")}</div>
          <span>{t("gs_empty_desc")}</span>
        </div>
        <Button type="primary" icon={<PlusOutlined />} disabled={locked} onClick={() => setDrawer({ open: true, set: null })}>
          {t("gs_new_set")}
        </Button>
        {drawerEl}
      </div>
    );
  }

  const meta = (s) => `${t("gs_games_count", { n: s.items?.length ?? 0 })} · ${t("gs_providers_count", { n: providerCount(s) })}`;

  return (
    <>
      <div className="lb-cmp-setrow">
        <label className="lb-cmp-field">
          <span className="lb-cmp-label">{t("gs_type_label")}</span>
          <Select
            placeholder={t("gs_pick_set")}
            value={current ? current.id : undefined}
            onChange={(id) => onChange(id, sets.find((s) => s.id === id))}
            showSearch
            optionFilterProp="name"
            optionLabelProp="display"
            options={sets.map((s) => ({
              value: s.id,
              name: s.name,
              label: (
                <span className="lb-gs-opt">
                  <span>{s.name}</span>
                  <span className="num">{meta(s)}</span>
                </span>
              ),
              display: (
                <span>
                  {s.name} <span className="lb-cmp-dim">· {meta(s)}</span>
                </span>
              ),
            }))}
          />
        </label>
        <Button disabled={!current || locked} onClick={() => setDrawer({ open: true, set: current })}>
          {t("gs_edit_games")}
        </Button>
        {newButton}
      </div>

      {value && !current && <p className="lb-gs-missing">{t("gs_set_missing")}</p>}

      {current && (
        <>
          <ul className="lb-cmp-games is-six">
            {games.map((it) => (
              <li key={it.id}>
                <div className="lb-cmp-game-img">
                  <img src={imgUrl(it.game.img_game)} onError={onImgError} alt="" loading="lazy" />
                  <img className="lb-cmp-game-logo" src={imgUrl(it.game.game_provider?.img_provider)} onError={onImgError} alt="" />
                </div>
                <div>
                  <div className="lb-cmp-game-name">{it.game.game_name}</div>
                  <div className="lb-cmp-game-prov">{it.game.game_provider?.provider_name}</div>
                </div>
              </li>
            ))}
          </ul>
          <p className="lb-cmp-help">
            {games.length > CARDS_PER_SEND
              ? t("gs_hint_random5", { n: games.length, k: CARDS_PER_SEND })
              : t("gs_hint_all", { n: games.length })}{" "}
            · {t("gs_values_label")} <b>{valueLine(t, current)}</b> {t("gs_values_where")}
          </p>
        </>
      )}
      {drawerEl}
    </>
  );
}
