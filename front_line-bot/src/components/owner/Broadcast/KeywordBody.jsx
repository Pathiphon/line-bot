import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Input } from "antd";
import { EditOutlined, SearchOutlined } from "@ant-design/icons";
import apiauth from "../../../config/owner/apiauth";
import { getLimit } from "../../../config/owner/subscriptionLimits";
import { useCopy } from "../../../ui/copy";
import { Sk } from "../../../ui/Skeleton";
import flex from "../../../ui/flex/flexCard";
import { AnswerThumb, isCard } from "../Keyword/Answer";
import { silentWords } from "../Keyword/Talk";
import "../Keyword/keyword.css";

// "คีย์เวิร์ด" in the broadcast composer: send the answer of a keyword, as it is when the time comes.

const ALT = 30; // the broadcast's notification text
const FIND_FROM = 9;

// The notification text a keyword brings along: whole words, as many as fit.
export const altOf = (k) => {
  const s = String(k.alt_text || (isCard(k) && flex.autoAlt(k.card, k.card.vals)) || k.content || k.keyword).split("\n")[0].trim();
  if (s.length <= ALT) return s;
  if (!window.Intl?.Segmenter) return Array.from(s).reduce((out, ch) => (out.length + ch.length <= ALT ? out + ch : out), "").trim();
  let out = "";
  for (const w of new Intl.Segmenter("th", { granularity: "word" }).segment(s)) {
    if ((out + w.segment).length > ALT) break;
    out += w.segment;
  }
  return out.trim() || s.slice(0, ALT);
};

// The ones the plan lets a broadcast use: switched-off ones too, but open ones take the places first
// (the server: planItems.broadcastKeywordIds).
const usable = (list, limit) => new Set([...list].sort((a, b) => a.status - b.status || a.order - b.order || a.id - b.id).slice(0, limit).map((k) => k.id));

// data: { keywordId, list, gone }. later: it goes out at a set time. onPick(keyword) after a choice.
export default function KeywordBody({ data, onPatch, later, onPick }) {
  const { c } = useCopy();
  const navigate = useNavigate();
  const { list, keywordId } = data;
  const limit = getLimit("keyword_limit");
  const [failed, setFailed] = useState(false);
  const [again, setAgain] = useState(false); // choosing another one
  const [q, setQ] = useState("");

  const load = () => {
    setFailed(false);
    apiauth
      .get("api/keyword/allKeyword/me")
      .then(({ data: rows }) => {
        const k = rows.find((x) => x.id === keywordId);
        onPatch({ list: rows, ...(keywordId && !k ? { keywordId: null, gone: true } : {}) });
        if (k) onPick(k);
      })
      .catch(() => setFailed(true));
  };
  // Read again each time it is shown: a card may have been changed in another tab.
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed && !list) {
    return (
      <div className="lb-cmp-emptybox">
        <span>{c("gp_load_fail")}</span>
        <Button onClick={load}>{c("retry")}</Button>
      </div>
    );
  }
  if (!list) return <Sk w="100%" h={124} />;
  if (!list.length || limit <= 0) {
    return (
      <div className="lb-cmp-emptybox">
        <div>
          <div className="lb-cmp-emptybox-title">{c(limit <= 0 ? "bk_off" : "bk_none")}</div>
          {c(limit <= 0 ? "bk_off_p" : "bk_none_p")}
        </div>
        <Link to={limit <= 0 ? "/login/plan" : "/login/keyword/new"}>{c(limit <= 0 ? "bk_off_go" : "kw_add")}</Link>
      </div>
    );
  }

  const ok = usable(list, limit);
  const now = list.find((k) => k.id === keywordId);
  const kind = (k) => (isCard(k) ? k.card.name : c("kw_text"));
  if (now && !again) {
    return (
      <div className="lb-bk">
        <div className="lb-kw-chosen">
          <AnswerThumb k={now} />
          <div>
            <b>{now.keyword}</b>
            <p>{kind(now)}</p>
            {now.status !== 0 && <p>{c("bk_closed")}</p>}
          </div>
          <div className="lb-bk-acts">
            <Button icon={<EditOutlined />} onClick={() => navigate(`/login/keyword/edit/${now.id}`)}>
              {c(isCard(now) ? "bk_edit" : "kw_edit")}
            </Button>
            <Button onClick={() => setAgain(true)}>{c("bk_change")}</Button>
          </div>
        </div>
        {!ok.has(now.id) && <p className="lb-over-note">{c("bk_over")}</p>}
        {silentWords(now, list, limit).map(([word, why]) => (
          <p key={word} className="lb-bc-note">
            {c(`bk_mute_${why}`, { word })}
          </p>
        ))}
        {later && <p className="lb-cmp-help">{c("bk_latest")}</p>}
      </div>
    );
  }

  const find = q.trim().toLowerCase();
  const shown = list.filter((k) => `${k.keyword} ${kind(k)} ${k.content}`.toLowerCase().includes(find));
  return (
    <div>
      {data.gone && !now && (
        <p className="lb-bk-gone" role="status">
          {c("bk_gone")}
        </p>
      )}
      <div className="lb-bk-top">
        <h3>{c("bk_choose")}</h3>
        {now && (
          <button type="button" className="lb-cmp-linkbtn" onClick={() => setAgain(false)}>
            {c("bk_keep", { word: now.keyword })}
          </button>
        )}
        {list.length >= FIND_FROM && <Input allowClear prefix={<SearchOutlined />} value={q} onChange={(e) => setQ(e.target.value)} placeholder={c("kw_find")} aria-label={c("kw_find")} />}
      </div>
      {shown.length === 0 && <p className="lb-cmp-help">{c("kw_none")}</p>}
      <div className="lb-kw-pick lb-bk-pick">
        {shown.map((k) => (
          <button
            key={k.id}
            type="button"
            disabled={!ok.has(k.id)}
            aria-pressed={k.id === keywordId}
            onClick={() => {
              setAgain(false);
              setQ("");
              onPatch({ keywordId: k.id, gone: false });
              onPick(k);
            }}
          >
            <AnswerThumb k={k} />
            <b>{k.keyword}</b>
            <small>
              {kind(k)}
              {!ok.has(k.id) ? ` · ${c("bk_over_s")}` : k.status !== 0 ? ` · ${c("kw_is_off")}` : ""}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}
