import React, { useCallback, useEffect, useRef, useState } from "react";
import { imgUrl, onImgError } from "../../../../ui/picture";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "antd";
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import apiauth from "../../../../config/apiauth";
import OpenNotification from "../../../../Toast/OpenNotification";
import { confirmDelete } from "../../../../ui/confirm";
import { useCopy } from "../../../../ui/copy";
import LoadFail from "../../../../ui/LoadFail";
import { PageSkeleton } from "../../../../ui/Skeleton";
import { moveTo } from "../../../owner/Game/gameLib";
import { Place, SortList, SortRow } from "../../../owner/Game/parts";
import AddGameModal from "./AddGameModal";
import "../../catalog.css";

// /admin/provider/:providerId: the games of one provider, in order. Only a card's number moves it, so
// swiping over the cards on a phone just scrolls.
export default function Game() {
  const { c } = useCopy();
  const { providerId } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [games, setGames] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(null); // a game, or {} for a new one
  const order = useRef([]); // the ids in the last order the server has, to return to when a save fails

  const load = useCallback(async () => {
    try {
      const [one, all] = await Promise.all([
        apiauth.get(`api/game_provider/OneProviderAdmin/${providerId}`),
        apiauth.get(`api/game/allGameAdmin/${providerId}`),
      ]);
      order.current = all.data.map((g) => g.id);
      setProvider(one.data || {});
      setGames(all.data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [providerId]);
  useEffect(() => {
    load();
  }, [load]);

  const back = (
    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/admin/provider")}>
      {c("ad_prov_back")}
    </Button>
  );
  if (failed) {
    return (
      <>
        {back}
        <LoadFail title={c("ad_game_load_fail")} note={c("ad_load_note")} onRetry={load} />
      </>
    );
  }
  if (!games) return <PageSkeleton />;

  const move = async (from, to) => {
    if (from === to) return;
    const next = moveTo(games, from, to);
    setGames(next);
    try {
      await apiauth.put("api/game/updateOrderGame", next.map((g, i) => ({ id: g.id, order: i + 1 })));
      order.current = next.map((g) => g.id);
    } catch {
      setGames((now) => [...now].sort((a, b) => order.current.indexOf(a.id) - order.current.indexOf(b.id)));
      OpenNotification({ message: c("ad_order_fail"), type: 4 });
    }
  };
  const remove = async (g) => {
    if (!(await confirmDelete(c, { title: c("ad_game_del_t", { name: g.game_name }), text: c("ad_del_gone") }))) return;
    try {
      await apiauth.delete(`api/game/deleteGame/${g.id}`);
      OpenNotification({ message: c("ad_did_del"), type: 1 });
      load();
    } catch {
      OpenNotification({ message: c("ad_del_fail"), type: 4 });
    }
  };

  return (
    <div>
      {editing && <AddGameModal game={editing.id ? editing : null} providerId={providerId} onClose={() => setEditing(null)} onSaved={load} />}
      {back}
      <div className="lb-cat-head">
        <img src={imgUrl(provider.img_provider)} onError={onImgError} alt="" />
        <div>
          <h2>{provider.provider_name}</h2>
          <p>
            {c("ad_games_n", { n: games.length })} · {c("ad_order_hint")}
          </p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>
          {c("ad_game_add")}
        </Button>
      </div>
      {games.length === 0 && <div className="lb-empty">{c("ad_game_none")}</div>}
      <div className="lb-cat-grid" data-sortlist>
        <SortList grid ids={games.map((g) => g.id)} onMove={move}>
          {games.map((g, i) => (
            <SortRow key={g.id} id={g.id} disabled={games.length < 2} className="lb-cat-game">
              {({ handle }) => (
                <>
                  <img src={imgUrl(g.img_game)} onError={onImgError} alt="" loading="lazy" />
                  <Place handle={handle} place={i + 1} total={games.length} disabled={games.length < 2} label={c("gp_order_of", { name: g.game_name })} tip={c("gp_order_tip")} onPlace={(to) => move(i, to - 1)} />
                  <b>{g.game_name}</b>
                  <div className="lb-cat-foot">
                    <span title={c("ad_game_color")}>
                      <i style={{ background: g.hex_color }} aria-hidden="true" />
                      <span className="num">{g.hex_color}</span>
                    </span>
                    {g.status !== 0 && <span className="lb-tag">{c("ad_off")}</span>}
                    <Button type="text" size="small" icon={<EditOutlined />} aria-label={c("ad_edit_of", { name: g.game_name })} onClick={() => setEditing(g)} />
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={c("kw_del", { name: g.game_name })} onClick={() => remove(g)} />
                  </div>
                </>
              )}
            </SortRow>
          ))}
        </SortList>
      </div>
    </div>
  );
}
