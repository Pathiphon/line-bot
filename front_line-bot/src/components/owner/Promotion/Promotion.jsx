import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { Button, Grid, Switch } from "antd";
import { DeleteOutlined, EditOutlined, MobileOutlined, PlusOutlined } from "@ant-design/icons";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useCookies } from "react-cookie";
import { useTranslation } from "react-i18next";
import apiauth from "../../../config/owner/apiauth";
import { getLimit } from "../../../config/owner/subscriptionLimits";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import OpenNotification from "../../../Toast/OpenNotification";
import { confirmDelete } from "../../../ui/confirm";
import { useCopy } from "../../../ui/copy";
import LoadFail from "../../../ui/LoadFail";
import { overPlanIds, OverPlanNote } from "../../../ui/overPlan";
import PageToolbar, { readOnly } from "../../../ui/PageToolbar";
import { PageSkeleton } from "../../../ui/Skeleton";
import Table from "../../../ui/SkTable";
import { moveTo } from "../Game/gameLib";
import { Place, SortList, SortRow } from "../Game/parts";
import AddPromotion from "./AddPromotion";
import PromotionChat from "./PromotionChat";

// One LINE message holds ten promotion cards, whatever the plan allows.
const CARDS_PER_MESSAGE = 10;

// A translated hint whose quoted LINE keyword is shown as a key chip.
function KeywordHint({ text, keyword }) {
  const parts = String(text).split(`'${keyword}'`);
  if (parts.length < 2) return text;
  return (
    <>
      {parts[0]}
      <span className="lb-kbd">{keyword}</span>
      {parts.slice(1).join(`'${keyword}'`)}
    </>
  );
}

// A table row that moves; its number is what is dragged.
const RowHandle = createContext({});
function Row(props) {
  const { listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: props["data-row-key"] });
  const handle = useMemo(() => ({ ref: setActivatorNodeRef, ...listeners }), [setActivatorNodeRef, listeners]);
  const style = { ...props.style, transform: CSS.Translate.toString(transform), transition, ...(isDragging ? { position: "relative", zIndex: 1 } : {}) };
  return (
    <RowHandle.Provider value={handle}>
      <tr {...props} ref={setNodeRef} style={style} />
    </RowHandle.Provider>
  );
}
const RowPlace = (props) => <Place handle={useContext(RowHandle)} {...props} />;

export default function Promotion() {
  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));
  const { t } = useTranslation();
  const { c } = useCopy();
  const narrow = Grid.useBreakpoint().md === false;
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const order = useRef([]); // the ids in the last order the server has, to return to when a save fails
  const [editing, setEditing] = useState(null); // { id } of the one in the form; id null for a new one
  // The chat beside the list: the shop, the promotion to bring into view, and the panel on small screens.
  const [owner, setOwner] = useState(null);
  const [at, setAt] = useState(null);
  const [phone, setPhone] = useState(false);
  const closePhone = useCallback(() => setPhone(false), []);

  const [cookies] = useCookies([TOKEN_KEY_OWNER]);
  const limit = getLimit("promotion_limit", cookies[TOKEN_KEY_OWNER].subscription_status);

  const load = useCallback(async () => {
    try {
      const { data } = await apiauth.get(`api/promotion/getallpromotionOwner/${ownerId}`);
      order.current = data.map((p) => p.id);
      setList(data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [ownerId]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    apiauth
      .get("api/game_provider/previewOwner")
      .then((res) => setOwner(res.data))
      .catch(() => setOwner({}));
  }, []);

  const rows = list || [];
  // Open promotions that are not sent, because the plan or one LINE message covers fewer.
  const sendable = Math.min(limit, CARDS_PER_MESSAGE);
  const over = overPlanIds(rows, sendable);
  const openCount = rows.filter((p) => p.status === 0).length;
  const byPlan = limit <= CARDS_PER_MESSAGE;
  const sent = rows.filter((p) => p.status === 0 && !over.includes(p.id));
  const fixed = rows.length < 2 || readOnly();

  const move = async (from, to) => {
    if (from === to || fixed) return;
    const next = moveTo(rows, from, to).map((p, i) => ({ ...p, order: i + 1 }));
    setList(next);
    try {
      await apiauth.put("api/promotion/updateOrderOwnerPromotion", next.map((p) => ({ id: p.id, order: p.order })));
      order.current = next.map((p) => p.id);
    } catch {
      setList((now) => [...now].sort((a, b) => order.current.indexOf(a.id) - order.current.indexOf(b.id)).map((p, i) => ({ ...p, order: i + 1 })));
      OpenNotification({ message: c("ad_order_fail"), type: 4 });
    }
  };

  const changeStatus = async ({ id, status }) => {
    const put = (value) => setList((now) => now.map((p) => (p.id === id ? { ...p, status: value } : p)));
    const next = status === 0 ? 1 : 0;
    if (next === 0) setAt({ id });
    put(next);
    try {
      await apiauth.put(`api/promotion/updateStatusOwnerPromotion/${id}`, { status: next });
    } catch {
      put(status);
      OpenNotification({ message: c("pr_switch_fail"), type: 4 });
    }
  };

  const remove = async (id, n) => {
    if (!(await confirmDelete(c, { title: t("confirm_dele_this_promotion"), text: `${t("no_number")} ${n}` }))) return;
    try {
      // The server removes the promotion's picture with it.
      await apiauth.delete(`api/promotion/deletePromotion/${id}`);
      OpenNotification({ message: c("ad_did_del"), type: 1 });
      load();
    } catch {
      OpenNotification({ message: c("ad_del_fail"), type: 4 });
    }
  };

  // ─── the pieces of a promotion, the same in the table and on a phone ───
  const placeOf = (i) => ({ place: i + 1, total: rows.length, disabled: fixed, label: c("pr_order_of", { n: i + 1 }), tip: c("gp_order_tip"), onPlace: (to) => move(i, to - 1) });
  const picture = (p, i) => <img src={imgUrl(p.img_promotion)} onError={onImgError} alt={c("pr_nth", { n: i + 1 })} loading="lazy" />;
  const status = (p, i) => (
    <div className="lb-over-cell">
      <Switch checkedChildren={t("enable")} unCheckedChildren={t("disable")} checked={p.status === 0} aria-label={c("pr_switch", { n: i + 1 })} onChange={() => changeStatus(p)} />
      {over.includes(p.id) && <span className="lb-tag lb-tag--amber">{t(byPlan ? "over_tag_promotion" : "over_tag_line")}</span>}
    </div>
  );
  const actions = (p, i) => (
    <div className="lb-row-actions" style={{ alignItems: "center" }}>
      <Button size="small" icon={<EditOutlined />} aria-label={c("pr_edit_nth", { n: i + 1 })} onClick={() => setEditing({ id: p.id })}>
        {t("edit")}
      </Button>
      <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={c("pr_del_nth", { n: i + 1 })} disabled={readOnly()} onClick={() => remove(p.id, i + 1)} />
    </div>
  );
  // Pressing a row anywhere but its controls shows that card in the chat.
  const showInChat = (id) => (e) => !e.target.closest("button,input") && setAt({ id });

  const columns = [
    { title: t("no_number"), key: "place", align: "center", width: 64, render: (_, p, i) => <RowPlace {...placeOf(i)} /> },
    { title: t("image"), key: "image", width: 116, render: (_, p, i) => picture(p, i) },
    { title: t("reply_message"), key: "text", render: (_, p) => <div className="lb-pr-text">{p.content_txt}</div> },
    { title: t("status"), key: "status", width: 92, align: "center", render: (_, p, i) => status(p, i) },
    { title: t("management"), key: "actions", width: 136, align: "center", render: (_, p, i) => actions(p, i) },
  ];
  const empty = <div className="lb-empty">{c("pr_none")}</div>;

  const body = () => {
    if (failed) return <LoadFail title={c("pr_load_fail")} note={c("pr_load_note")} onRetry={load} />;
    const ids = rows.map((p) => p.id);
    if (!narrow)
      return (
        <SortList ids={ids} onMove={move}>
          <Table
            rowKey="id"
            scroll={{ x: 560 }}
            components={{ body: { row: Row } }}
            className="table-striped-rows"
            pagination={false}
            columns={columns}
            dataSource={rows}
            loading={!list}
            locale={{ emptyText: empty }}
            onRow={(p) => ({ onClick: showInChat(p.id) })}
          />
        </SortList>
      );
    if (!list) return <PageSkeleton />;
    if (!rows.length) return empty;
    return (
      <div className="lb-pr-rows">
        <SortList ids={ids} onMove={move}>
          {rows.map((p, i) => (
            <SortRow key={p.id} id={p.id} disabled={fixed} className="lb-pr-row" onClick={showInChat(p.id)}>
              {({ handle }) => (
                <>
                  <Place handle={handle} {...placeOf(i)} />
                  {picture(p, i)}
                  <div className="lb-pr-text">{p.content_txt}</div>
                  <div className="lb-pr-foot">
                    {status(p, i)}
                    {actions(p, i)}
                  </div>
                </>
              )}
            </SortRow>
          ))}
        </SortList>
      </div>
    );
  };

  return (
    <div className="lb-gp lb-kw lb-pr">
      <div className="lb-panel lb-pr-list">
        {editing && <AddPromotion isModalPromotion showModalPromotion={() => setEditing(null)} get_AllPromotion={load} allPromotion={rows} getId={editing.id} />}
        <PageToolbar meter={{ label: t("promotion"), used: list && !failed ? rows.length : "–", limit }} hint={<KeywordHint text={t("use_keyword_promotion")} keyword="PROMOTION" />}>
          <Button className="lb-gp-see" icon={<MobileOutlined />} onClick={() => setPhone(true)}>
            {c("kw_see")}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ id: null })} disabled={!list || failed || rows.length >= limit || readOnly()}>
            {t("add")} {t("promotion")}
          </Button>
        </PageToolbar>
        {over.length > 0 && !failed && <OverPlanNote>{t(byPlan ? "over_note_promotion" : "over_note_line", { open: openCount, limit: sendable })}</OverPlanNote>}
        {body()}
      </div>
      <PromotionChat owner={owner} items={list && !failed ? sent : null} failed={failed} at={at} open={phone} onClose={closePhone} />
    </div>
  );
}
