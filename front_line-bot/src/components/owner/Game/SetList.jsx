import React from "react";
import { Button, Switch } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { useCopy } from "../../../ui/copy";
import { OverPlanNote } from "../../../ui/overPlan";
import { hm } from "../../../ui/time";
import { imgUrl, onImgError } from "../Broadcast/GameSetDrawer";
import { CARDS, overlap } from "./gameLib";
import { Grip, SortList, SortRow, Stretch } from "./parts";

// Time, name, how many games, and anything that keeps the set from being used as it looks.
function SetInfo({ s, used, live }) {
  const { c } = useCopy();
  const clash = overlap(used, s);
  return (
    <>
      <div className="lb-gp-set-time num">
        {hm(s.a)}–{hm(s.b)}
        {s.b < s.a && <small>{c("gp_overnight")}</small>}
      </div>
      <div className="lb-gp-set-body">
        <div className="lb-gp-set-name">
          {s.name}
          <small>{c(s.games.length > CARDS ? "gp_games_of" : "gp_games_n", { n: s.games.length })}</small>
          {live && <span className="lb-tag lb-tag--live lb-gp-live">{c("gp_in_use")}</span>}
          {s.on && !used.includes(s) && <span className="lb-tag lb-tag--amber">{c("gp_over_tag")}</span>}
        </div>
        <div className="lb-gp-set-games">
          {s.games.slice(0, 5).map((g) => (
            <img key={g.id} src={imgUrl(g.img)} onError={onImgError} alt={g.name} title={g.name} />
          ))}
        </div>
        {clash && <p>{c("gp_overlap", { from: hm(clash.a), to: hm(clash.b), name: clash.by.name })}</p>}
      </div>
    </>
  );
}

// The customer's time sets of one provider, in the order the bot looks through them.
//   used  the ones the plan lets the bot use; live  the one in use right now, or null
export default function SetList({ sets, used, live, limit, locked, canAdd, onAdd, onEdit, onMove, onSwitch, onRemove }) {
  const { c } = useCopy();
  const open = sets.filter((s) => s.on).length;
  const full = sets.length >= limit;
  return (
    <section className="lb-panel">
      <div className="lb-gp-head">
        <div>
          <h3>{c("gp_sets_h")}</h3>
          <p>{c("gp_sets_p")}</p>
        </div>
        <span className="lb-gp-meter">
          <b className="num">
            {sets.length} / {limit}
          </b>
          {c("gp_sets_unit")}
        </span>
        <Button type="primary" icon={<PlusOutlined />} disabled={locked || full || !canAdd} title={full ? c("gp_sets_full") : undefined} onClick={onAdd}>
          {c("gp_sets_add")}
        </Button>
      </div>

      {open > limit && (
        <div className="lb-gp-over">
          <OverPlanNote>{c("gp_sets_over", { open, limit })}</OverPlanNote>
        </div>
      )}

      {sets.length ? (
        <div data-sortlist>
          <SortList ids={sets.map((s) => s.id)} onMove={onMove}>
            {sets.map((s, i) => (
              <SortRow key={s.id} id={s.id} disabled={locked} className={`lb-gp-set${s.on ? "" : " is-off"}`}>
                {({ handle }) => (
                  <>
                    <Grip {...handle} id={s.id} name={s.name} index={i} count={sets.length} onMove={onMove} disabled={locked || sets.length < 2} />
                    <SetInfo s={s} used={used} live={live === s} />
                    <Switch checked={s.on} disabled={locked} aria-label={c("gp_set_on", { name: s.name })} onChange={(on) => onSwitch(s, on)} />
                    <div className="lb-gp-set-acts">
                      <Button size="small" icon={<EditOutlined />} disabled={locked} onClick={() => onEdit(s)}>
                        {c("gp_edit")}
                      </Button>
                      <Button
                        size="small"
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        disabled={locked}
                        aria-label={c("gp_del", { name: s.name })}
                        title={c("gp_del", { name: s.name })}
                        onClick={() => onRemove(s)}
                      />
                    </div>
                  </>
                )}
              </SortRow>
            ))}
          </SortList>
        </div>
      ) : (
        <div className="lb-gp-blank">
          <div className="lb-gp-rule" aria-hidden="true">
            <div className="lb-gp-bar">
              <Stretch a={0} b={1200}>
                {c("gp_rand")}
              </Stretch>
              <Stretch a={1200} b={1440} kind="is-ghost">
                20:00
              </Stretch>
            </div>
          </div>
          <p>{c("gp_sets_none")}</p>
        </div>
      )}
    </section>
  );
}
