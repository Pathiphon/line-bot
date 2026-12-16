import React, { forwardRef, useMemo, useRef } from "react";
import { useCopy } from "../../../ui/copy";
import CardForm, { CardColors, Seg } from "../../../ui/flex/CardForm";
import { freshVals } from "../../../ui/flex/cardVals";
import { FlexView } from "../../../ui/flex/FlexView";
import flex from "../../../ui/flex/flexCard";
import { BotSays, ChatTop, PhonePanel } from "../../owner/Game/parts";

// The right side of the card design screens: the card in the chat, or the form a customer gets for it,
// to try out. card: { doc, marks, colors } or null; vals: what was tried, or null.
export default forwardRef(function TemplatePreview({ card, vals, onVals, tab, onTab, files, open, onClose, editing, onPart }, chat) {
  const { c } = useCopy();
  const mine = useRef(new Map());
  const fresh = useMemo(() => (card ? freshVals(card) : null), [card]);
  const contents = useMemo(() => (card ? flex.fill(card, vals || {}, vals ? "ghost" : "demo") : null), [card, vals]);
  const shop = { name: c("ct_shop") };
  const change = (fn) => onVals((old) => fn(old || fresh));
  const asks = card && flex.partsOf(card.doc).some((p) => card.marks[p.key]?.on);
  const form = tab === "form" && card;

  const note = form ? (
    c("ct_try_form")
  ) : vals ? (
    <>
      {c("ct_tried")}{" "}
      <button type="button" className="lb-cmp-linkbtn" onClick={() => onVals(null)}>
        {c("ct_tried_back")}
      </button>
    </>
  ) : (
    c("ct_same_sizes")
  );

  return (
    <PhonePanel
      title={<Seg label={c("ct_preview")} value={tab} options={[["chat", c("ct_tab_chat")], ["form", c("ct_tab_form")]]} onChange={onTab} />}
      note={card ? note : null}
      open={open}
      onClose={onClose}
      plain={form}
    >
      {form ? (
        <div className="lb-ct-form">
          {asks ? <CardForm card={card} vals={vals || fresh} onChange={change} files={files || mine.current} /> : <p className="lb-gp-hint">{c("ct_form_none")}</p>}
          <CardColors card={card} vals={vals || fresh} onChange={change} />
        </div>
      ) : (
        <>
          <ChatTop owner={shop} />
          <div className={`lb-ph-chat${editing ? " is-edit" : ""}`} ref={chat} onClick={(e) => onPart?.(e.target.closest("[data-f]")?.dataset.f)}>
            {contents ? (
              <>
                <span className="lb-gp-me">{c("kw_word")}</span>
                <BotSays owner={shop}>
                  <FlexView contents={contents} />
                </BotSays>
              </>
            ) : (
              <div className="lb-kw-sys">{c("ct_empty")}</div>
            )}
          </div>
          <div className="lb-ph-input">Aa</div>
        </>
      )}
    </PhonePanel>
  );
});
