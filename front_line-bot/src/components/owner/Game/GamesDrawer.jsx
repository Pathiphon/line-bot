import React, { useEffect, useState } from "react";
import { Button, Drawer } from "antd";
import { useCopy } from "../../../ui/copy";
import { GameTiles } from "./parts";

// Which games the bot draws from: all of the provider's, or the customer's own choice.
// chosen: game ids, empty = all. onSave(ids) with the same meaning.
export default function GamesDrawer({ open, name, games, chosen, onClose, onSave }) {
  const { c } = useCopy();
  const [all, setAll] = useState(true);
  const [ids, setIds] = useState([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!open) return;
    setAll(!chosen.length);
    setIds(chosen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = async () => {
    setSaving(true);
    await onSave(all ? [] : ids);
    setSaving(false);
  };
  const toggle = (g) => setIds((v) => (v.includes(g.id) ? v.filter((x) => x !== g.id) : [...v, g.id]));
  const option = (value, title, text) => (
    <label className="lb-gp-opt">
      <input type="radio" name="gp-pool" checked={all === value} onChange={() => setAll(value)} />
      <span>
        <b>{title}</b>
        <span>{text}</span>
      </span>
    </label>
  );
  return (
    <Drawer
      open={open}
      onClose={() => !saving && onClose()} // what is being saved stays on screen until the answer comes
      width="min(760px, 100vw)"
      destroyOnClose
      className="lb-gp-drawer"
      title={c("gp_g_title")}
      footer={
        <div className="lb-gp-foot">
          <Button disabled={saving} onClick={onClose}>{c("gp_cancel")}</Button>
          <Button type="primary" loading={saving} disabled={!all && !ids.length} onClick={save}>
            {all ? c("gp_g_use_all") : c("gp_g_use", { n: ids.length })}
          </Button>
        </div>
      }
    >
      <fieldset className="lb-gp-stack" disabled={saving}>
        <div>
          {option(true, c("gp_g_all", { name }), c("gp_g_all_p"))}
          {option(false, c("gp_g_own"), c("gp_g_own_p"))}
        </div>
        {!all && <GameTiles games={games} picked={ids} onToggle={toggle} />}
      </fieldset>
    </Drawer>
  );
}
