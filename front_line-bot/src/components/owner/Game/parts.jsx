import React, { useEffect, useRef, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { Button, Input } from "antd";
import { CloseOutlined, HolderOutlined, SearchOutlined } from "@ant-design/icons";
import { closestCenter, DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { rectSortingStrategy, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useCopy } from "../../../ui/copy";
import { fmtNum } from "../../../ui/format";
import { hm } from "../../../ui/time";
import { FirstCard, GameCard, LABELS } from "../Broadcast/PhonePreview";
import { NUMS } from "./gameLib";
import "../Broadcast/broadcast.css";
import "./games.css";

// Pieces shared by the provider list, the provider page and their drawers.

// ─── rows that move: drag the handle (mouse or finger), or press the arrow keys on it ───
const QUIET = { onDragStart: () => "", onDragOver: () => "", onDragEnd: () => "", onDragCancel: () => "" };

// onMove(from, to) with positions in `ids`. grid: cards in rows and columns instead of a list.
export function SortList({ ids, onMove, grid, children }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={grid ? [restrictToParentElement] : [restrictToVerticalAxis, restrictToParentElement]}
      accessibility={{ announcements: QUIET, screenReaderInstructions: { draggable: "" } }}
      onDragEnd={({ active, over }) => over && active.id !== over.id && onMove(ids.indexOf(active.id), ids.indexOf(over.id))}
    >
      <SortableContext items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

// children({ handle, position }): spread `handle` on what is dragged; `position` counts from 1 and
// follows the row while it moves.
export function SortRow({ id, disabled, className = "", children, ...rest }) {
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging, index, newIndex } = useSortable({ id, disabled });
  return (
    <div
      ref={setNodeRef}
      className={`${className}${isDragging ? " is-held" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...rest}
    >
      {children({ handle: { ref: setActivatorNodeRef, ...listeners }, position: (newIndex >= 0 ? newIndex : index) + 1 })}
    </div>
  );
}

// A row's number: type a new one, or drag it. onPlace counts from 1.
export function Place({ handle, place, total, disabled, label, tip, onPlace }) {
  const [typed, setTyped] = useState(null);
  const commit = () => {
    const n = parseInt(typed, 10);
    setTyped(null);
    if (n) onPlace(Math.min(total, Math.max(1, n)));
  };
  return (
    <input
      {...handle}
      className="lb-gp-no num"
      inputMode="numeric"
      value={typed ?? place}
      disabled={disabled}
      title={tip}
      aria-label={label}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 3))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setTyped(null);
      }}
    />
  );
}

// The dots at the start of a row.
export const Grip = React.forwardRef(function Grip({ id, name, number, index, count, onMove, disabled, ...drag }, ref) {
  const { c } = useCopy();
  const onKeyDown = (e) => {
    const to = index + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0);
    if (to === index) return;
    e.preventDefault();
    if (to < 0 || to >= count) return;
    onMove(index, to);
    const scope = e.currentTarget.closest("[data-sortlist]");
    requestAnimationFrame(() => scope?.querySelector(`[data-grip="${id}"]`)?.focus());
  };
  return (
    <button type="button" className="lb-gp-grip" {...drag} ref={ref} data-grip={id} disabled={disabled} title={c("gp_move_tip")} aria-label={c("gp_move", { name })} onKeyDown={onKeyDown}>
      <HolderOutlined />
      {number && <b>{number}</b>}
    </button>
  );
});

// ─── the three number ranges ───
export const digitsOnly = (v) => v.replace(/[๐-๙]/g, (d) => d.charCodeAt(0) - 0xe50).replace(/\D/g, "").slice(0, 6);

// value: { w: [low, high], s: [...], m: [...] } as typed; errors: { w: copy key or null, ... }
export function RangeFields({ value, errors, onChange, placeholder, disabled, stacked }) {
  const { c } = useCopy();
  return (
    <div className={`lb-gp-ranges${stacked ? " is-stacked" : ""}`}>
      {NUMS.map(({ key, label, unit, max }) => {
        const name = c(label);
        const put = (i, v) => onChange({ ...value, [key]: value[key].map((old, k) => (k === i ? digitsOnly(v) : old)) });
        const field = (i) => (
          <Input
            className="num"
            inputMode="numeric"
            status={errors[key] ? "error" : ""}
            disabled={disabled}
            placeholder={placeholder}
            value={value[key][i]}
            aria-label={c(i ? "gp_high" : "gp_low", { name })}
            aria-invalid={!!errors[key]}
            onChange={(e) => put(i, e.target.value)}
          />
        );
        return (
          <div key={key}>
            <span className="lb-gp-label">{name}</span>
            <div className="lb-gp-range">
              {field(0)}
              <span>{c("gp_to")}</span>
              {field(1)}
              <span>{unit}</span>
            </div>
            {errors[key] && (
              <p className="lb-gp-err" role="alert">
                {c(errors[key], { max: fmtNum(max) })}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── games to press ───
export function GameTiles({ games, picked, onToggle }) {
  const { c } = useCopy();
  const [q, setQ] = useState("");
  const shown = games.filter((g) => String(g.name).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div>
      <Input allowClear value={q} onChange={(e) => setQ(e.target.value)} prefix={<SearchOutlined />} placeholder={c("gp_g_find")} aria-label={c("gp_g_find")} />
      {shown.length ? (
        <div className="lb-gp-tiles">
          {shown.map((g) => {
            const on = picked.includes(g.id);
            return (
              <button key={g.id} type="button" aria-pressed={on} onClick={() => onToggle(g)}>
                <img src={imgUrl(g.img)} onError={onImgError} alt="" loading="lazy" />
                <span>{g.name}</span>
                <i aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={on ? "M3 8.5l3.2 3.2L13 4.8" : "M8 3v10M3 8h10"} />
                  </svg>
                </i>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="lb-gp-hint">{c("gp_g_none")}</p>
      )}
    </div>
  );
}

// ─── the hours under a day bar ───
export const Hours = () => (
  <div className="lb-gp-hours num" aria-hidden="true">
    {[0, 360, 720, 1080].map((m) => (
      <span key={m} style={{ left: `${(m / 1440) * 100}%` }}>
        {hm(m)}
      </span>
    ))}
    <span style={{ left: "100%" }}>24:00</span>
  </div>
);
export const Stretch = ({ a, b, kind = "", children }) => (
  <span className={kind} style={{ left: `${(a / 1440) * 100}%`, width: `${((b - a) / 1440) * 100}%` }}>
    <em>{children}</em>
  </span>
);

// ─── the chat on the right; under 1280px it opens over the page ───
const Back = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 3L5 8l5 5" />
  </svg>
);

// The panel and the phone's frame; `children` is what the screen shows. plain: no phone around it.
export function PhonePanel({ title, action, note, open, onClose, plain, children }) {
  const { c } = useCopy();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <aside className={`lb-gp-phone${open ? " is-open" : ""}`} aria-label={c("gp_chat_label")} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lb-panel">
        <div className="lb-gp-phone-head">
          <h2>{title}</h2>
          {action}
          <Button type="text" className="lb-gp-phone-x" icon={<CloseOutlined />} aria-label={c("gp_close_preview")} onClick={onClose} />
        </div>
        <div className="lb-gp-phone-body">
          {plain ? (
            children
          ) : (
            <div className="lb-ph-frame">
              <div className="lb-ph-screen">{children}</div>
            </div>
          )}
          {note && <p className="lb-ph-note">{note}</p>}
        </div>
      </div>
    </aside>
  );
}
// The bot's name on top of the chat, and something it says.
export const ChatTop = ({ owner }) => (
  <div className="lb-ph-bar-top">
    <Back />
    <img src={imgUrl(owner?.img_icon)} onError={onImgError} alt="" />
    <span>{owner?.name}</span>
  </div>
);
export const BotSays = ({ owner, children }) => (
  <div className="lb-ph-msg">
    <img src={imgUrl(owner?.img_icon)} onError={onImgError} alt="" className="lb-ph-avatar" />
    {children}
  </div>
);

export function ChatPhone({ owner, said, children, ...panel }) {
  return (
    <PhonePanel {...panel}>
      <ChatTop owner={owner} />
      <div className="lb-ph-chat">
        <span className="lb-gp-me">{said}</span>
        <BotSays owner={owner}>{children}</BotSays>
      </div>
    </PhonePanel>
  );
}

export const ChatHint = ({ children }) => <div className="lb-ph-bub is-hint">{children}</div>;

// The BONUSTIME menu: 12 providers on a page, in order, as the bot sends it.
export const PER_PAGE = 12;
export function ChatMenu({ owner, providers, picked }) {
  const pages = [];
  for (let i = 0; i < providers.length; i += PER_PAGE) pages.push(providers.slice(i, i + PER_PAGE));
  return (
    <div className="lb-ph-carousel">
      {pages.map((page) => (
        <div key={page[0].id} className="lb-gp-menu" style={{ background: owner?.theme_color || "#4d0000" }}>
          <div className="lb-gp-menu-top">
            <img src={imgUrl(owner?.img_logo)} onError={onImgError} alt="" />
            <img src={imgUrl(owner?.btn_login)} onError={onImgError} alt="" />
            <img src={imgUrl(owner?.btn_register)} onError={onImgError} alt="" />
          </div>
          <div className="lb-gp-menu-grid">
            {page.map((p) => (
              <img key={p.id} src={imgUrl(p.game_provider?.img_provider)} onError={onImgError} alt={p.game_provider?.provider_name} className={picked.has(p.id) ? "is-hot" : ""} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// First card, then the games. `turn` changes when other cards are drawn: the rail then goes back to
// the first game, with the edge of the first card in view.
export function ChatCards({ owner, cards, turn }) {
  const rail = useRef(null);
  useEffect(() => {
    if (rail.current) rail.current.scrollLeft = 218;
  }, [turn, owner]);
  const L = LABELS[owner?.language] || LABELS.EN;
  return (
    <div className="lb-ph-carousel lb-gp-cards" ref={rail}>
      <FirstCard owner={owner || {}} />
      {cards.map((g) => (
        <GameCard key={g.id} g={g} L={L} />
      ))}
    </div>
  );
}
