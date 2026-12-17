import React, { useEffect, useState } from "react";
import { imgUrl, onImgError } from "../../../ui/picture";
import { radioKeys, radioTab } from "../../../ui/radioKeys";
import { IMAGE_MAX_MB, tooBig } from "../../../ui/upload";
import { Link } from "react-router-dom";
import { Button, Input, Select, Switch } from "antd";
import { DeleteOutlined, SwapOutlined, UploadOutlined } from "@ant-design/icons";
import apiauth from "../../../config/owner/apiauth";
import OpenNotification from "../../../Toast/OpenNotification";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
import { fitImage, IMAGE_SPECS } from "../../../ui/ImageFit";
import { OverPlanNote } from "../../../ui/overPlan";
import { getLimit } from "../../../config/owner/subscriptionLimits";
import GameSetPicker from "./GameSetPicker";
import KeywordBody from "./KeywordBody";
import { CARDS_PER_SEND, fmt } from "./GameSetDrawer";

// The body of each message type in the broadcast composer. Every body reports changes as a
// patch (onPatch({...})) that the composer merges into that type's draft.

// Same cap as the server (PROMOTION_CARDS): one carousel carries at most this many promotion cards.
export const PROMO_SLOTS = 10;
const PROMO_ROW = 5;
const bySortOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

export function TextBody({ t, data, onPatch }) {
  const val = data.text ?? "";
  return (
    <div className="lb-cmp-stack">
      <label className="lb-cmp-field">
        <span className="lb-cmp-label">{t("cmp_text_label")}</span>
        <Input.TextArea
          autoSize={{ minRows: 4, maxRows: 10 }}
          maxLength={500}
          value={val}
          placeholder={t("insert_txt")}
          onChange={(e) => onPatch({ text: e.target.value.slice(0, 500) })}
        />
      </label>
      <div className="lb-cmp-count num">{val.length}/500</div>
    </div>
  );
}

export function ImageBody({ t, data, onPatch }) {
  const preview = data.previewUrl ?? null;

  const handleFile = async (e) => {
    const input = e.target;
    const picked = input.files[0];
    if (!picked) return;
    if (tooBig(picked)) {
      OpenNotification({ message: t("image_too_big", { n: IMAGE_MAX_MB }), type: 3 });
      return;
    }
    // Opens the fit dialog only when the ratio differs from the recommended size.
    const file = await fitImage(picked, IMAGE_SPECS.broadcast);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onPatch({ img_message: file, previewUrl: reader.result, fileName: picked.name });
    reader.readAsDataURL(file);
  };

  const fileInput = (
    <input type="file" accept="image/png, image/jpeg, image/webp" className="lb-cmp-file" onChange={handleFile} />
  );
  const spec = (
    <p className="lb-cmp-help">
      {t("cmp_image_spec")}
      <br />
      {t("cmp_image_fit")}
    </p>
  );

  if (!preview) {
    return (
      <label className="lb-cmp-drop">
        <UploadOutlined style={{ fontSize: 22 }} />
        <span className="lb-cmp-drop-title">{t("upload_image")}</span>
        {spec}
        {fileInput}
      </label>
    );
  }
  return (
    <div className="lb-cmp-image">
      <img src={preview} alt={t("cmp_image_alt")} />
      <div className="lb-cmp-image-meta">
        <div className="lb-cmp-image-name">{data.fileName || data.img_message?.name || t("image")}</div>
        {spec}
        <div className="lb-cmp-row">
          <label className="ant-btn ant-btn-default lb-cmp-filebtn">
            <SwapOutlined />
            <span>{t("cmp_image_change")}</span>
            {fileInput}
          </label>
          <Button danger icon={<DeleteOutlined />} onClick={() => onPatch({ img_message: null, previewUrl: null, fileName: null, keepImage: false })}>
            {t("cmp_image_remove")}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PromotionBody({ t, data, onPatch }) {
  const [loading, setLoading] = useState(!data.promos);
  const promos = data.promos ?? [];
  // The server already sends only what the plan covers; this is the number to show.
  const slots = Math.min(PROMO_SLOTS, getLimit("promotion_limit") || PROMO_SLOTS);

  useEffect(() => {
    const ownerId = localStorage.getItem(TOKEN_KEY_OWNER);
    apiauth
      .get(`api/promotion/getallpromotionOwnerOpen/${ownerId}`)
      .then((res) => {
        const list = [...(res.data || [])].sort(bySortOrder).slice(0, PROMO_SLOTS);
        onPatch({ promos: list, promotionLength: list.length });
      })
      .catch(() => OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 }))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <div className="lb-cmp-empty">{t("loading")}</div>;
  if (!promos.length) {
    return (
      <div className="lb-cmp-emptybox">
        <span>{t("cmp_promo_none")}</span>
        <Link to="/login/promotion">{t("cmp_promo_go")}</Link>
      </div>
    );
  }
  // Empty slots only finish the last row, so a short list does not show a wall of blanks.
  const empty = Math.min(slots - promos.length, (PROMO_ROW - (promos.length % PROMO_ROW)) % PROMO_ROW);
  return (
    <div className="lb-cmp-stack">
      <p className="lb-cmp-lead">{t("cmp_promo_lead", { n: promos.length, max: slots })}</p>
      <ol className="lb-cmp-promos">
        {promos.map((p, i) => (
          <li key={p.id}>
            <img src={imgUrl(p.img_promotion)} onError={onImgError} alt={t("cmp_promo_n", { n: i + 1 })} />
            <span className="num">{i + 1}</span>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <li key={`e${i}`} className="is-empty">
            {t("cmp_promo_empty")}
          </li>
        ))}
      </ol>
      <Link className="lb-cmp-link" to="/login/promotion">
        {t("cmp_promo_go")}
      </Link>
    </div>
  );
}

// A provider's game time ("ชุดเวลาจากค่ายเกม"): one provider, numbers as set in the game time.
function ProviderTimeBody({ t, data, onPatch }) {
  const [times, setTimes] = useState(null);

  useEffect(() => {
    const ownerId = localStorage.getItem(TOKEN_KEY_OWNER);
    apiauth
      .get(`api/owner_game_time/getAllGameTimeByOwner/${ownerId}`)
      .then((res) => {
        const list = (res.data || []).map((gt) => ({ ...gt, owner_game_schedules: [...(gt.owner_game_schedules || [])].sort(bySortOrder) }));
        setTimes(list);
        // A cloned broadcast keeps its game time; take the full schedules (with providers) from the live list.
        const current = list.find((gt) => gt.id === data.gameTimeId);
        if (current) onPatch({ schedules: current.owner_game_schedules, pickName: current.name, pickCount: current.owner_game_schedules.length });
      })
      .catch(() => setTimes([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (times === null) return <div className="lb-cmp-empty">{t("loading")}</div>;
  if (!times.length) {
    return (
      <div className="lb-cmp-emptybox">
        <span>{t("cmp_time_none")}</span>
        <Link to="/login/game_setting">{t("cmp_time_go")}</Link>
      </div>
    );
  }

  const providerOf = (gt) => gt.owner_game_schedules[0]?.game?.game_provider?.provider_name;
  const games = data.schedules ?? [];
  const pickedOver = times.some((gt) => gt.id === data.gameTimeId && gt.over_plan);
  return (
    <>
      <label className="lb-cmp-field" style={{ maxWidth: 420 }}>
        <span className="lb-cmp-label">{t("cmp_time_label")}</span>
        <Select
          placeholder={t("select_set_game")}
          value={data.gameTimeId ?? undefined}
          onChange={(id) => {
            const gt = times.find((x) => x.id === id);
            onPatch({ gameTimeId: id, schedules: gt.owner_game_schedules, pickName: gt.name, pickCount: gt.owner_game_schedules.length });
          }}
          optionLabelProp="display"
          options={times.map((gt) => {
            const meta = [providerOf(gt), t("gs_games_count", { n: gt.owner_game_schedules.length }), gt.over_plan && t("over_tag_short")].filter(Boolean).join(" · ");
            return {
              value: gt.id,
              disabled: Boolean(gt.over_plan),
              label: (
                <span className="lb-gs-opt">
                  <span>{gt.name}</span>
                  <span className="num">{meta}</span>
                </span>
              ),
              display: (
                <span>
                  {gt.name} <span className="lb-cmp-dim">· {meta}</span>
                </span>
              ),
            };
          })}
        />
      </label>
      {pickedOver && <OverPlanNote>{t("cmp_time_over")}</OverPlanNote>}
      {games.length > 0 && (
        <ul className="lb-cmp-games is-four">
          {games.map((s) => (
            <li key={s.id}>
              <img src={imgUrl(s.game?.img_game)} onError={onImgError} alt="" />
              <div>
                <div className="lb-cmp-game-name">{s.game?.game_name}</div>
                <div className="lb-cmp-game-stat num">{t("cmp_time_stat", { win: s.winrate, mul: fmt(s.multiply) })}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="lb-cmp-help">
        {games.length > CARDS_PER_SEND ? t("cmp_time_hint_random", { n: games.length, k: CARDS_PER_SEND }) : t("cmp_time_hint")}
      </p>
    </>
  );
}

// "ชุดของฉัน": the customer's own set from any providers, plus a sample of one send for the preview.
function MySetBody({ t, data, onPatch }) {
  const loadSample = (id) => {
    if (!id) return onPatch({ sample: [] });
    apiauth
      .get(`api/broadcast/gameSets/${id}/sample`)
      .then((res) => onPatch({ sample: res.data || [] }))
      .catch(() => onPatch({ sample: [] }));
  };

  // GameSetPicker reports the chosen set on mount too (a cloned broadcast), which loads the sample.
  return (
    <GameSetPicker
      t={t}
      value={data.gameSetId ?? null}
      onChange={(id, set) => {
        onPatch({
          gameSetId: id ?? null,
          pickName: set?.name ?? null,
          pickCount: set?.items?.length ?? 0,
          sample: undefined,
        });
        loadSample(id);
      }}
    />
  );
}

export function GameBody({ t, data, onPatch }) {
  const source = data.source === "mine" ? "mine" : "provider";
  return (
    <div className="lb-cmp-stack" style={{ gap: 14 }}>
      {/* First in the order the cards go out: the cover card leads the carousel. */}
      <div className="lb-cmp-switchrow is-top">
        <div>
          <div id="cmp-fc-l" className="lb-cmp-switch-title">
            {t("cmp_first_card")}
          </div>
          <div className="lb-cmp-help" style={{ marginTop: 2 }}>
            {t("cmp_first_card_desc")} · <Link to="/login/setting">{t("cmp_first_card_edit")}</Link>
          </div>
        </div>
        <Switch aria-labelledby="cmp-fc-l" checked={data.firstCard !== false} onChange={(on) => onPatch({ firstCard: on })} />
      </div>

      <div>
        <span className="lb-cmp-label" id="cmp-src-l">
          {t("cmp_game_source")}
        </span>
        <div className="lb-cmp-seg" role="radiogroup" onKeyDown={radioKeys} aria-labelledby="cmp-src-l">
          {[
            ["provider", t("gs_source_provider")],
            ["mine", t("gs_source_mine")],
          ].map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={source === v} tabIndex={radioTab(source === v)} onClick={() => onPatch({ source: v })}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {source === "provider" ? <ProviderTimeBody t={t} data={data} onPatch={onPatch} /> : <MySetBody t={t} data={data} onPatch={onPatch} />}
    </div>
  );
}

export const BODY = { text: TextBody, image: ImageBody, keyword: KeywordBody, promotion: PromotionBody, gameTime: GameBody };

export const defaultDraft = (type) =>
  ({
    text: { text: "" },
    image: { img_message: null, previewUrl: null },
    keyword: { keywordId: null },
    promotion: { promotionLength: 0 },
    gameTime: { source: "provider", gameTimeId: null, schedules: [], gameSetId: null, firstCard: true },
  })[type] || {};
