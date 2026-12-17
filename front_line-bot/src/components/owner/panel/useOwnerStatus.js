import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import apiauth from "../../../config/owner/apiauth";
import { setLiveStatus } from "../../../config/owner/subscriptionLimits";

export const OwnerStatusContext = createContext({ status: null, reload: () => {} });
export const useOwnerStatus = () => useContext(OwnerStatusContext);

// Loads the customer's plan status once, then again when the tab regains focus
// (an operator renewal shows up without a re-login).
export function useOwnerStatusLoader() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(false);
  const last = useRef(0);

  const reload = useCallback(async () => {
    try {
      const res = await apiauth.get("api/subscription/me");
      last.current = Date.now();
      setLiveStatus(res.data);
      setStatus(res.data);
      setError(false);
    } catch (e) {
      // 403 already leads to the sign-in page; anything else would leave the skeleton up for good.
      if (e.response?.status !== 403) setError(true);
    }
  }, []);

  useEffect(() => {
    reload();
    const onFocus = () => {
      if (Date.now() - last.current > 60 * 1000) reload();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [reload]);

  return { status, error, reload };
}
