import React, { useEffect, useState } from "react";
import { Button, Drawer, Input } from "antd";
import { CloseOutlined, RetweetOutlined } from "@ant-design/icons";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import { hm, toMin } from "../../../ui/time";
import TimeField from "../../../ui/TimeField";
import { imgUrl, onImgError } from "../Broadcast/GameSetDrawer";
import { CARDS, length, moveTo, NUMS, pieces, roll, setBody } from "./gameLib";
import { digitsOnly, GameTiles, Grip, Hours, SortList, SortRow, Stretch } from "./parts";

const END_QUICK = ["12:00", "18:00", "21:00", "23:59"];
const NEW = { name: "", a: null, b: null, on: true, games: [] };
// The same limits as the provider's ranges, so numbers drawn from those always pass.
const okNum = (g, { key, max }) => g[key] !== "" && Number(g[key]) >= 1 && Number(g[key]) <= max;

const problemWith = (d) => {
  if (!d.name.trim()) return "gp_s_e_name";
  if (d.a === null || d.b === null) return "gp_s_e_time";
  if (d.a === d.b) return "gp_s_e_same";
  if (!d.games.length) return "gp_s_e_game";
  if (d.games.some((g) => !NUMS.every((n) => okNum(g, n)))) return "gp_s_e_num";
  return null;
};

// One time set: its name, its hours, its games in the order they are sent, and each game's numbers.
//   set     a set to edit, {} for a new one, null = closed
//   others  the other sets the bot uses, drawn behind this one on the day bar
//   range   the provider's ranges: a game just added gets numbers drawn from them
export default function SetDrawer({ set, providerSettingId, games, others, range, onClose, onSaved }) {
  const { c } = useCopy();
  const [d, setD] = useState(NEW);
  const [problem, setProblem] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!set) return;
    setD({ ...NEW, ...set });
    setProblem(null);
  }, [set]);

  const patch = (p) => {
    setD((v) => ({ ...v, ...(typeof p === "function" ? p(v) : p) }));
    setProblem(null);
  };
  const toggle = (g) =>
    patch((v) => ({ games: v.games.some((x) => x.id === g.id) ? v.games.filter((x) => x.id !== g.id) : [...v.games, { ...g, ...roll(range) }] }));
  const setNum = (id, key, v) => patch((old) => ({ games: old.games.map((g) => (g.id === id ? { ...g, [key]: digitsOnly(v) } : g)) }));
  const move = (from, to) => patch((v) => ({ games: moveTo(v.games, from, to) }));

  const save = async () => {
    const bad = problemWith(d);
    setProblem(bad);
    if (bad) return;
    setSaving(true);
    try {
      await apiauth.post("api/owner_game_time/crateOwnerGameTime", setBody(d, providerSettingId));
      onSaved(d);
    } catch (err) {
      OpenNotification({ message: c(err?.response?.status === 405 ? "gp_sets_full" : "gp_fail"), type: 4 });
    }
    setSaving(false);
  };

  const n = d.games.length;
  const timed = d.a !== null && d.b !== null && d.a !== d.b;
  const spell = () => {
    const all = length(d.a, d.b);
    const h = Math.floor(all / 60);
    const m = all % 60;
    return [h > 0 && c("gp_s_h", { n: h }), m > 0 && c("gp_s_m", { n: m })].filter(Boolean).join(" ");
  };
  const badTime = (v) => problem === "gp_s_e_same" || (problem === "gp_s_e_time" && v === null);

  return (
    <Drawer
      open={!!set}
      onClose={() => !saving && onClose()} // what is being saved stays on screen until the answer comes
      width="min(760px, 100vw)"
      destroyOnClose
      className="lb-gp-drawer"
      title={c(d.id ? "gp_s_edit" : "gp_s_add")}
      footer={
        <div className="lb-gp-foot">
          {problem && <p role="alert">{c(problem)}</p>}
          <Button disabled={saving} onClick={onClose}>{c("gp_cancel")}</Button>
          <Button type="primary" loading={saving} onClick={save}>
            {c("gp_s_save")}
          </Button>
        </div>
      }
    >
      <fieldset className="lb-gp-stack" disabled={saving}>
        <div>
          <div className="lb-gp-set-form">
            <div>
              <label className="lb-gp-label" htmlFor="gp-name">
                {c("gp_s_name")}
              </label>
              <Input
                id="gp-name"
                maxLength={30}
                value={d.name}
                placeholder={c("gp_s_name_ph")}
                status={problem === "gp_s_e_name" ? "error" : ""}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </div>
            <div>
              <label className="lb-gp-label" htmlFor="gp-start">
                {c("gp_s_start")}
              </label>
              <TimeField id="gp-start" label={c("gp_s_start_l")} value={d.a === null ? null : hm(d.a)} invalid={badTime(d.a)} onChange={(v) => patch({ a: toMin(v) })} />
            </div>
            <div>
              <label className="lb-gp-label" htmlFor="gp-end">
                {c("gp_s_end")}
              </label>
              <TimeField
                id="gp-end"
                label={c("gp_s_end_l")}
                value={d.b === null ? null : hm(d.b)}
                quick={END_QUICK}
                suggest={d.a === null ? undefined : hm((d.a + 120) % 1440)}
                invalid={badTime(d.b)}
                onChange={(v) => patch({ b: toMin(v) })}
              />
            </div>
          </div>
          <p className="lb-gp-hint">{c("gp_s_name_p")}</p>

          <div className="lb-gp-set-day">
            <div className="lb-gp-rule" aria-hidden="true">
              <div className="lb-gp-bar">
                {others.flatMap((o) =>
                  pieces(o.a, o.b).map(([a, b]) => (
                    <Stretch key={`${o.id}-${a}`} a={a} b={b} kind="is-ghost">
                      {o.name}
                    </Stretch>
                  ))
                )}
                {timed &&
                  pieces(d.a, d.b).map(([a, b]) => (
                    <Stretch key={`me-${a}`} a={a} b={b} kind="is-set">
                      {c("gp_s_this")}
                    </Stretch>
                  ))}
              </div>
            </div>
            <Hours />
            {timed && <p className="lb-gp-hint">{c(d.b < d.a ? "gp_s_len_over" : "gp_s_len", { len: spell(), to: hm(d.b) })}</p>}
          </div>
        </div>

        <div>
          <div className="lb-gp-line">
            <h3>{c("gp_s_games", { n })}</h3>
            {n > 0 && (
              <Button size="small" icon={<RetweetOutlined />} onClick={() => patch((v) => ({ games: v.games.map((g) => ({ ...g, ...roll(range) })) }))}>
                {c("gp_s_fill")}
              </Button>
            )}
          </div>
          <p className="lb-gp-hint">{c(n > CARDS ? "gp_s_many" : n > 1 ? "gp_s_order" : n ? "gp_s_few" : "gp_s_empty")}</p>
          {n > 0 && (
            <div className="lb-gp-games" data-sortlist>
              <div className="lb-gp-game is-head" aria-hidden="true">
                <span>{c("gp_s_game")}</span>
                <div className="lb-gp-nums">
                  {NUMS.map(({ key, label }) => (
                    <span key={key}>{c(label)}</span>
                  ))}
                </div>
              </div>
              <SortList ids={d.games.map((g) => g.id)} onMove={move}>
                {d.games.map((g, i) => (
                  <SortRow key={g.id} id={g.id} className="lb-gp-game">
                    {({ handle, position }) => (
                      <>
                        <Grip {...handle} id={g.id} name={g.name} number={position} index={i} count={n} onMove={move} disabled={n < 2} />
                        <img src={imgUrl(g.img)} onError={onImgError} alt="" />
                        <b>{g.name}</b>
                        <div className="lb-gp-nums">
                          {NUMS.map((num) => (
                            <label key={num.key}>
                              <em>{c(num.label)}</em>
                              <Input
                                className="num"
                                inputMode="numeric"
                                prefix={num.unit === "x" ? "x" : null}
                                suffix={num.unit === "%" ? "%" : null}
                                value={g[num.key]}
                                status={problem === "gp_s_e_num" && !okNum(g, num) ? "error" : ""}
                                aria-label={`${c(num.label)} ${g.name}`}
                                onChange={(e) => setNum(g.id, num.key, e.target.value)}
                              />
                            </label>
                          ))}
                        </div>
                        <Button type="text" className="lb-gp-out" icon={<CloseOutlined />} aria-label={c("gp_s_out", { name: g.name })} title={c("gp_s_out", { name: g.name })} onClick={() => toggle(g)} />
                      </>
                    )}
                  </SortRow>
                ))}
              </SortList>
            </div>
          )}
        </div>

        <div>
          <h3 className="lb-gp-h-tiles">{c("gp_s_more")}</h3>
          <GameTiles games={games} picked={d.games.map((g) => g.id)} onToggle={toggle} />
        </div>
      </fieldset>
    </Drawer>
  );
}
