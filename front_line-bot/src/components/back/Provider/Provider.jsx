import React, { useCallback, useEffect, useRef, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { Link } from "react-router-dom";
import { Button } from "antd";
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined } from "@ant-design/icons";
import apiauth from "../../../config/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { confirmDelete } from "../../../ui/confirm";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import PageToolbar from "../../../ui/PageToolbar";
import { PageSkeleton } from "../../../ui/Skeleton";
import { moveTo } from "../../owner/Game/gameLib";
import { Place, SortList, SortRow } from "../../owner/Game/parts";
import AddCampModal from "./AddCampModal";
import "../catalog.css";

// /admin/provider: the game providers every customer gets, in their default order.
export default function Provider() {
  const { c } = useCopy();
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(null); // a provider, or {} for a new one
  const order = useRef([]); // the ids in the last order the server has, to return to when a save fails

  const load = useCallback(async () => {
    try {
      const { data } = await apiauth.get("api/game_provider/allProviderAdmin");
      order.current = data.map((p) => p.id);
      setList(data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (failed) return <LoadFail title={c("ad_prov_load_fail")} note={c("ad_load_note")} onRetry={load} />;
  if (!list) return <PageSkeleton />;

  const move = async (from, to) => {
    if (from === to) return;
    const next = moveTo(list, from, to);
    setList(next);
    try {
      await apiauth.put("api/game_provider/updateOrderProvider", next.map((p, i) => ({ id: p.id, order: i + 1 })));
      order.current = next.map((p) => p.id);
    } catch {
      setList((now) => [...now].sort((a, b) => order.current.indexOf(a.id) - order.current.indexOf(b.id)));
      OpenNotification({ message: c("ad_order_fail"), type: 4 });
    }
  };
  const remove = async (p) => {
    const games = p.games_count ?? 0;
    const sure = await confirmDelete(c, {
      title: c("ad_prov_del_t", { name: p.provider_name }),
      text: games ? c("ad_prov_del_games", { n: games }) : c("ad_del_gone"),
    });
    if (!sure) return;
    try {
      await apiauth.delete(`api/game_provider/deleteProvider/${p.id}`);
      OpenNotification({ message: c("ad_did_del"), type: 1 });
      load();
    } catch {
      OpenNotification({ message: c("ad_del_fail"), type: 4 });
    }
  };

  return (
    <div>
      {editing && <AddCampModal provider={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={load} />}
      <PageToolbar
        hint={
          <>
            {c("ad_prov_all")} <b className="num lb-cat-n">{list.length}</b> · {c("ad_order_hint")}
          </>
        }
      >
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({})}>
          {c("ad_prov_add")}
        </Button>
      </PageToolbar>
      {list.length === 0 && <div className="lb-empty">{c("ad_prov_none")}</div>}
      <div className="lb-cat-rows" data-sortlist>
        <SortList ids={list.map((p) => p.id)} onMove={move}>
          {list.map((p, i) => (
            <SortRow key={p.id} id={p.id} disabled={list.length < 2} className="lb-cat-row">
              {({ handle }) => (
                <>
                  <Place handle={handle} place={i + 1} total={list.length} disabled={list.length < 2} label={c("gp_order_of", { name: p.provider_name })} tip={c("gp_order_tip")} onPlace={(to) => move(i, to - 1)} />
                  <img src={imgUrl(p.img_provider)} onError={onImgError} alt="" loading="lazy" />
                  <div className="lb-cat-name">
                    <b>{p.provider_name}</b>
                    <small>
                      {c("ad_games_n", { n: p.games_count ?? 0 })}
                      {p.status !== 0 && <span className="lb-tag">{c("ad_off")}</span>}
                    </small>
                  </div>
                  <div className="lb-cat-acts">
                    <Link to={`/admin/provider/${p.id}`} aria-label={c("ad_prov_games_of", { name: p.provider_name })}>
                      <EyeOutlined aria-hidden="true" />
                      {c("ad_prov_games")}
                    </Link>
                    <Button size="small" icon={<EditOutlined />} aria-label={c("ad_edit_of", { name: p.provider_name })} onClick={() => setEditing(p)}>
                      {c("edit")}
                    </Button>
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={c("kw_del", { name: p.provider_name })} onClick={() => remove(p)} />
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
