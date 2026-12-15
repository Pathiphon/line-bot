import { useEffect, useState } from "react";
import api from "../../config/api";
import { LINE_URL } from "./siteConfig";

/**
 * Turns what the operator typed in Website settings into a LINE link.
 * "@yourbot" -> official account, "yourid" -> personal ID, a full URL (lin.ee, line.me) is kept.
 */
export function lineUrl(raw) {
  const v = String(raw || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(lin\.ee|line\.me)\//i.test(v)) return `https://${v}`;
  return v.startsWith("@")
    ? `https://line.me/R/ti/p/${encodeURIComponent(v)}`
    : `https://line.me/ti/p/~${encodeURIComponent(v)}`;
}

/** The LINE the home page's contact buttons open: the operator's setting, else the siteConfig fallback. */
export default function useContactUrl() {
  const [url, setUrl] = useState(LINE_URL);
  useEffect(() => {
    let live = true;
    api
      .get("/api/subscription/contact")
      .then((res) => {
        const u = lineUrl(res.data && res.data.line_id);
        if (live && u) setUrl(u);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return url;
}
