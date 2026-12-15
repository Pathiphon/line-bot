import React from "react";
import { Tooltip } from "antd";

// Why a send did not go out, in the owner's words. The server stores the raw text from the
// LINE call (axios: "Request failed with status code 429", "timeout of 10000ms exceeded", …)
// or "MISSED" for a run the scheduler skipped because it was not running at the time.
// "LINE_LIMIT: …" is the server's own check before calling LINE, already in Thai.
const LIMIT_PREFIX = "LINE_LIMIT: ";
const KINDS = [
  ["missed", (raw) => raw === "MISSED"],
  ["limit", (raw) => raw.startsWith(LIMIT_PREFIX)],
  ["token", (raw) => /status code 40[13]\b|access token|authenticat/i.test(raw)],
  ["quota", (raw) => /status code 429\b|quota|monthly limit/i.test(raw)],
  ["message", (raw) => /status code 4\d\d\b|unsupported message/i.test(raw)],
  ["network", (raw) => /status code 5\d\d\b|timeout|ECONN|ENOTFOUND|EAI_AGAIN|socket hang up|network/i.test(raw)],
];

export const explainRunError = (raw) => {
  const text = String(raw || "").trim();
  const hit = KINDS.find(([, test]) => test(text));
  const kind = hit ? hit[0] : "other";
  // For "limit" the problems are the explanation itself: show them, not just a tooltip.
  return { kind, raw: text, detail: kind === "limit" ? text.slice(LIMIT_PREFIX.length) : "" };
};

// Short form: one line, the raw text in a tooltip. Used in the daily table's "last send" cell.
export function RunErrorShort({ t, error }) {
  const { kind, raw, detail } = explainRunError(error);
  const body = <span>{t(`bc_err_${kind}`)}</span>;
  if (detail) return <Tooltip title={detail}>{body}</Tooltip>;
  return raw && kind !== "missed" ? <Tooltip title={t("bc_err_raw", { raw, interpolation: { escapeValue: false } })}>{body}</Tooltip> : body;
}

// Full form: the problem, then what to do. Used for failed sends in the history.
export default function RunError({ t, error }) {
  const { kind, raw, detail } = explainRunError(error);
  return (
    <div className="lb-bc-error" role="note">
      <b>{t(`bc_err_${kind}`)}</b>
      {detail && <span>{detail}</span>}
      <span>{t(`bc_err_${kind}_do`)}</span>
      {raw && !detail && kind !== "missed" && (
        <Tooltip title={raw}>
          <small tabIndex={0}>{t("bc_err_details")}</small>
        </Tooltip>
      )}
    </div>
  );
}
