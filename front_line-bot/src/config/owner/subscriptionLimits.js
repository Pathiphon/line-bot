// Plan limits now come from the server (/api/subscription/me), which reads the plans table.
// The owner shell loads that status once and keeps it here so every screen sees the same numbers.
let live = null;
const listeners = new Set();

export const setLiveStatus = (status) => {
  live = status;
  listeners.forEach((fn) => fn(live));
};
export const getLiveStatus = () => live;
export const subscribeLiveStatus = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const KEYS = {
  promotion_limit: "promotion",
  gameTime_limit: "gameTime",
  keyword_limit: "keyword",
  broadcast_limit: "broadcast",
};

// Kept with the old signature so existing screens keep working; the status argument is ignored.
export const getLimit = (limitType) => {
  const key = KEYS[limitType] || limitType;
  const row = live?.usage?.find((u) => u.key === key);
  return row ? Number(row.limit) || 0 : 0;
};

export const hasFeature = (key) => !!live?.features?.[key];
export const isExpired = () => !!live?.expired;
