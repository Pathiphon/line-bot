import { useCallback, useRef, useState } from "react";
import { IMAGE_MAX_MB } from "./upload";

// [saving, save]: save(job) runs one save at a time. Presses that arrive while it runs are ignored, so a
// double press can never send the same thing twice; `saving` goes to the button's loading.
export default function useSave() {
  const running = useRef(false);
  const [saving, setSaving] = useState(false);
  const save = useCallback(async (job) => {
    if (running.current) return undefined;
    running.current = true;
    setSaving(true);
    try {
      return await job();
    } finally {
      running.current = false;
      setSaving(false);
    }
  }, []);
  return [saving, save];
}

// Why a form was not saved, in words to show above it. What was filled in is still there.
export const saveProblem = (c, err) => {
  if (!err?.response) return c("sv_offline");
  if (err.response.data?.code === "IMAGE_TOO_BIG") return c("sv_image_big", { n: IMAGE_MAX_MB });
  return c("sv_fail");
};
