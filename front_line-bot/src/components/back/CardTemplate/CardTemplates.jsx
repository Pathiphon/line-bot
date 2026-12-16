import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Switch } from "antd";
import { CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import apiauth from "../../../config/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { useCopy } from "../../../ui/copy";
import { PageSkeleton } from "../../../ui/Skeleton";
import { CardThumb } from "../../../ui/flex/FlexView";
import { moveTo } from "../../owner/Game/gameLib";
import { Grip, SortList, SortRow } from "../../owner/Game/parts";
import { ask } from "../../owner/Keyword/keywordLib";
import TemplatePreview from "./TemplatePreview";
import "../../owner/Keyword/keyword.css";
import "./cardTemplate.css";

// /admin/card_templates: the card designs customers choose from for their keywords.
export default function CardTemplates() {
  const { c } = useCopy();
  const navigate = useNavigate();
  const came = useLocation().state?.at;
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(null);
  const [vals, setVals] = useState(null);
  const [tab, setTab] = useState("chat");
  const [phone, setPhone] = useState(false);
  const closePhone = useCallback(() => setPhone(false), []);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const { data } = await apiauth.get("api/cardTemplate");
      setList(data);
      setAt((data.find((t) => t.id === came) || data[0])?.id ?? null);
    } catch {
      setFailed(true);
    }
  }, [came]);
  useEffect(() => {
    load();
  }, [load]);

  if (failed) {
    return (
      <div className="lb-panel lb-empty">
        <p>{c("gp_load_fail")}</p>
        <Button onClick={load}>{c("retry")}</Button>
      </div>
    );
  }
  if (!list) return <PageSkeleton />;

  const oops = () => OpenNotification({ message: c("gp_fail"), type: 4 });
  const show = (t) => {
    setAt(t.id);
    setVals(null);
    setPhone(true);
  };
  const patch = (id, v) => setList((rows) => rows.map((t) => (t.id === id ? { ...t, ...v } : t)));
  const setOn = async (t, on) => {
    patch(t.id, { status: on ? 0 : 1 });
    try {
      await apiauth.put(`api/cardTemplate/${t.id}/status`, { status: on ? 0 : 1 });
    } catch {
      patch(t.id, { status: on ? 1 : 0 });
      oops();
    }
  };
  const move = async (from, to) => {
    const was = list;
    const now = moveTo(list, from, to).map((t, i) => ({ ...t, order: i + 1 }));
    setList(now);
    try {
      await apiauth.put("api/cardTemplate/order", now.map(({ id, order }) => ({ id, order })));
    } catch {
      setList(was);
      oops();
    }
  };
  const remove = async (t) => {
    const ok = await ask({
      title: c("ct_del_t", { name: t.name }),
      text: t.uses ? c("ct_del_used", { n: t.uses }) : c("ct_del_p"),
      confirmButtonColor: "#e5484d",
      confirmButtonText: c("kw_del_ok"),
      cancelButtonText: c("gp_cancel"),
    });
    if (!ok) return;
    try {
      await apiauth.delete(`api/cardTemplate/${t.id}`);
      const left = list.filter((x) => x.id !== t.id);
      setList(left);
      if (at === t.id) setAt(left[0]?.id ?? null);
      OpenNotification({ message: c("ct_did_del"), type: 1 });
    } catch {
      oops();
    }
  };
  const shown = list.find((t) => t.id === at);

  return (
    <div className="lb-gp lb-kw">
      <div className="lb-gp-left">
        <p className="lb-gp-lead">{c("ct_lead")}</p>
        <section className="lb-panel" aria-label={c("nav_card_templates")}>
          <div className="lb-gp-tools">
            <span className="lb-ptool-meter">
              <span>{c("ct_offered")}</span>
              <b className="num">
                {list.filter((t) => t.status === 0).length} / {list.length}
              </b>
            </span>
            <Button type="primary" className="lb-kw-new" icon={<PlusOutlined />} onClick={() => navigate("/admin/card_templates/new")}>
              {c("ct_add")}
            </Button>
          </div>
          {list.length === 0 && <p className="lb-gp-none">{c("ct_none")}</p>}
          <div className="lb-kw-rows" data-sortlist>
            <SortList ids={list.map((t) => t.id)} onMove={move}>
              {list.map((t, i) => (
                <SortRow key={t.id} id={t.id} disabled={list.length < 2} className={`lb-kw-row${t.status === 0 ? "" : " is-off"}${at === t.id ? " is-picked" : ""}`}>
                  {({ handle }) => (
                    <>
                      <button type="button" className="lb-gp-link" aria-label={c("ct_show", { name: t.name })} onClick={() => show(t)} />
                      <Grip {...handle} id={t.id} name={t.name} number={i + 1} index={i} count={list.length} onMove={move} disabled={list.length < 2} />
                      <CardThumb card={t.card} mode="demo" />
                      <div className="lb-kw-t">
                        <b>{t.name}</b>
                        <span>{t.detail}</span>
                        <span>{t.uses ? c("ct_uses", { n: t.uses }) : c("ct_unused")}</span>
                      </div>
                      <Switch checked={t.status === 0} onChange={(on) => setOn(t, on)} aria-label={c("ct_offer", { name: t.name })} />
                      <div className="lb-kw-acts">
                        <Button icon={<EditOutlined />} onClick={() => navigate(`/admin/card_templates/edit/${t.id}`)}>
                          {c("kw_edit")}
                        </Button>
                        <Button type="text" icon={<CopyOutlined />} title={c("ct_copy")} aria-label={c("ct_copy_of", { name: t.name })} onClick={() => navigate("/admin/card_templates/new", { state: { copy: t.id } })} />
                        <Button type="text" danger icon={<DeleteOutlined />} title={c("kw_del_ok")} aria-label={c("kw_del", { name: t.name })} onClick={() => remove(t)} />
                      </div>
                    </>
                  )}
                </SortRow>
              ))}
            </SortList>
          </div>
        </section>
      </div>
      <TemplatePreview key={at} card={shown?.card || null} vals={vals} onVals={setVals} tab={tab} onTab={setTab} open={phone} onClose={closePhone} />
    </div>
  );
}
